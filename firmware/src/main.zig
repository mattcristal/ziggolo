//! Ziggolo Hackathon Firmware — Adafruit Feather RP2350 + BH1750 + BME280
//! Streams newline-delimited JSON telemetry compatible with Ziggolo's Web Serial Dashboard.
//!
//! Transport:
//!   By default streams NDJSON over USB-CDC (native RP2350 USB-C port, plug straight
//!   into Chrome/Edge Web Serial) and mirrors on UART0 (GP0/GP1 @ 115200 baud) for
//!   hardware debug probes.
const std = @import("std");
const microzig = @import("microzig");
const rp2xxx = microzig.hal;
const time = rp2xxx.time;
const usb = rp2xxx.usb;

const bh1750_mod = @import("bh1750.zig");
const bme280_mod = @import("bme280.zig");

// User-tunable constants (also parsed by Ziggolo's virtual simulator):
pub const BH1750_ADDR: u7 = 0x23; // ADA-4681 (0x5C if ADDR jumper HIGH)
pub const BME280_ADDR: u7 = 0x76; // BME280 STEMMA QT (0x77 if SDO jumper HIGH)
pub const POLL_INTERVAL_MS: u32 = 800;
pub const TEMP_WARN_C: f32 = 28.0;
pub const LUX_DARK_THRESHOLD: f32 = 80.0;

// Adafruit Feather RP2350 with HSTX Port (ADA-6000) Pin Mapping:
// - GPIO 0 / 1  -> UART0 TX / RX (115200 baud debug mirror)
// - GPIO 2 / 3  -> STEMMA QT / Qwiic I2C1 (SDA / SCL)
// - GPIO 7      -> Onboard Red User LED (D7)
// - GPIO 21     -> Onboard RGB NeoPixel (WS2812B)
const pin_config = rp2xxx.pins.GlobalConfiguration{
    .GPIO0 = .{ .name = "uart_tx", .function = .UART0_TX },
    .GPIO1 = .{ .name = "uart_rx", .function = .UART0_RX },
    .GPIO2 = .{ .name = "sda", .function = .I2C1_SDA },
    .GPIO3 = .{ .name = "scl", .function = .I2C1_SCL },
    .GPIO7 = .{ .name = "led", .direction = .out },
    .GPIO21 = .{ .name = "neopixel", .direction = .out },
};

// Native RP2350 USB-CDC virtual COM port (appears as Web Serial device over USB-C)
var usb_device: usb.Usb(.{}) = .{};
var usb_cdc_driver: usb.drivers.Cdc = .{};
var usb_drivers = [_]*usb.types.DeviceDriver{&usb_cdc_driver.driver};

var usb_config: usb.DeviceConfiguration = .{
    .device_descriptor = &.{
        .descriptor_type = usb.DescType.Device,
        .bcd_usb = 0x0200,
        .device_class = 0xEF,
        .device_subclass = 0x02,
        .device_protocol = 0x01,
        .max_packet_size0 = 64,
        .vendor = 0x239A, // Adafruit VID
        .product = 0x8148, // Feather RP2350 HSTX PID
        .bcd_device = 0x0100,
        .manufacturer_s = 1,
        .product_s = 2,
        .serial_s = 3,
        .num_configurations = 1,
    },
    .config_descriptor = &usb.drivers.Cdc.config_descriptor,
    .lang_descriptor = "\x04\x03\x09\x04",
    .descriptor_strings = &.{
        &usb.utf8ToUtf16Le("Ziggolo"),
        &usb.utf8ToUtf16Le("Feather RP2350 Sensor Hub"),
        &usb.utf8ToUtf16Le("ZIGGOLO-0001"),
    },
    .drivers = &usb_drivers,
};

fn usbWriteAll(bytes: []const u8) void {
    var written: usize = 0;
    var retries: u32 = 0;
    while (written < bytes.len and retries < 200) : (retries += 1) {
        usb_device.task(false) catch {};
        const slice = usb_cdc_driver.write(bytes[written..]);
        written += slice.len;
        if (written < bytes.len) time.sleep_us(250);
    }
}

fn sleepWhileServicingUsb(ms: u32) void {
    const start = time.get_time_since_boot();
    const target_us: u64 = start.to_us() + @as(u64, ms) * 1000;
    while (time.get_time_since_boot().to_us() < target_us) {
        usb_device.task(false) catch {};
        time.sleep_us(500);
    }
}

pub fn main() !void {
    const pins = pin_config.apply();

    // Initialize USB-CDC so Web Serial connects directly over USB-C
    usb_device.init_clk();
    usb_device.init_device(&usb_config) catch {};

    // Also mirror telemetry on UART0 (GP0/GP1 @ 115200 baud)
    const uart0 = rp2xxx.uart.instance.num(0);
    uart0.apply(.{
        .baud_rate = 115200,
        .clock_config = rp2xxx.clock_config,
    });
    const uart_writer = uart0.writer();

    const i2c1 = rp2xxx.i2c.instance.num(1);
    i2c1.apply(.{
        .clock_config = rp2xxx.clock_config,
        .baud_rate = 100_000,
    });

    const bh_addr: rp2xxx.i2c.Address = @enumFromInt(BH1750_ADDR);
    const bme_addr: rp2xxx.i2c.Address = @enumFromInt(BME280_ADDR);

    // Non-fatal init: if a STEMMA QT cable is unplugged at boot, keep running
    // and automatically re-initialize when plugged back in.
    var light_sensor: ?bh1750_mod.BH1750 = bh1750_mod.BH1750.init(i2c1, bh_addr) catch null;
    var env_sensor: ?bme280_mod.BME280 = bme280_mod.BME280.init(i2c1, bme_addr) catch null;

    var led_state = false;
    var line_buf: [256]u8 = undefined;

    while (true) {
        led_state = !led_state;
        pins.led.put(if (led_state) 1 else 0);

        if (light_sensor == null) {
            light_sensor = bh1750_mod.BH1750.init(i2c1, bh_addr) catch null;
        }
        if (env_sensor == null) {
            env_sensor = bme280_mod.BME280.init(i2c1, bme_addr) catch null;
        }

        const lux_opt: ?f32 = if (light_sensor) |sensor|
            sensor.readLux() catch blk: {
                light_sensor = null;
                break :blk null;
            }
        else
            null;

        const env_opt: ?bme280_mod.Reading = if (env_sensor) |sensor|
            sensor.read() catch blk: {
                env_sensor = null;
                break :blk null;
            }
        else
            null;

        const t_ms = time.get_time_since_boot().to_us() / 1000;
        const neo_hex = if (lux_opt == null and env_opt == null)
            "#f43f5e"
        else if (env_opt != null and env_opt.?.temp_c >= TEMP_WARN_C)
            "#ff4444"
        else if (lux_opt != null and lux_opt.? < LUX_DARK_THRESHOLD)
            "#6c63ff"
        else
            "#10d694";

        // Emit explicit JSON nulls when a sensor is disconnected/NACKing
        var fbs = std.io.fixedBufferStream(&line_buf);
        const w = fbs.writer();
        w.print("{{\"t_ms\":{d},", .{t_ms}) catch {};
        if (env_opt) |env| {
            w.print("\"temp_c\":{d:.2},\"hum_pct\":{d:.1},\"press_hpa\":{d:.2},", .{
                env.temp_c, env.hum_pct, env.press_hpa,
            }) catch {};
        } else {
            w.writeAll("\"temp_c\":null,\"hum_pct\":null,\"press_hpa\":null,") catch {};
        }
        if (lux_opt) |lux| {
            w.print("\"lux\":{d:.1},", .{lux}) catch {};
        } else {
            w.writeAll("\"lux\":null,") catch {};
        }
        w.print("\"led\":{},\"neopixel\":\"{s}\",\"bh1750_ok\":{},\"bme280_ok\":{}}}\r\n", .{
            led_state, neo_hex, lux_opt != null, env_opt != null,
        }) catch {};

        const line = fbs.getWritten();
        usbWriteAll(line);
        uart_writer.writeAll(line) catch {};

        sleepWhileServicingUsb(POLL_INTERVAL_MS);
    }
}
