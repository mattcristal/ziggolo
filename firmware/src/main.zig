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
const pixel = @import("neopixel.zig");
const usb = microzig.core.usb;

const bh1750_mod = @import("bh1750.zig");
const bme280_mod = @import("bme280.zig");

pub const std_options = microzig.std_options(.{});
pub const panic = microzig.panic;

comptime {
    _ = microzig.export_startup();
}

// Match these settings to the virtual dashboard:
pub const BH1750_ADDR: u7 = 0x23; // ADA-4681 (0x5C if ADDR jumper HIGH)
pub const BME280_ADDR: u7 = 0x76; // BME280 STEMMA QT (0x77 if SDO jumper HIGH)
pub const POLL_INTERVAL_MS: u32 = 800;
pub const TEMP_WARN_C: f32 = 28.0;
pub const LUX_DARK_THRESHOLD: f32 = 80.0;

// Adafruit Feather RP2350 with HSTX Port (ADA-6000) Pin Mapping:
// - GPIO 0 / 1  -> UART0 TX / RX (115200 baud debug mirror)
// - GPIO 2 / 3  -> STEMMA QT / Qwiic I2C1 (SDA / SCL)
// - GPIO 7      -> Onboard Red User LED (D13 in the Feather guide)
// - GPIO 21     -> Onboard RGB NeoPixel (WS2812B)
const pin_config = rp2xxx.pins.GlobalConfiguration{
    .GPIO0 = .{ .name = "uart_tx", .function = .UART0_TX },
    .GPIO1 = .{ .name = "uart_rx", .function = .UART0_RX },
    .GPIO2 = .{ .name = "sda", .function = .I2C1_SDA },
    .GPIO3 = .{ .name = "scl", .function = .I2C1_SCL },
    .GPIO7 = .{ .name = "led", .direction = .out },
    .GPIO21 = .{ .name = "neopixel", .function = .PIO0 },
};

// Native RP2350 USB-CDC virtual COM port (appears as Web Serial device over USB-C)
const UsbDevice = rp2xxx.usb.Polled(.{});

var usb_device: UsbDevice = undefined;

var usb_controller: usb.DeviceController(.{
    .device_triple = .unspecified,
    .vendor = .{ .id = 0x239A, .str = "Ziggolo" }, // Adafruit VID
    .product = .{ .id = 0x8148, .str = "Feather RP2350 Sensor Hub" }, // Feather RP2350 HSTX PID
    .bcd_device = .v1_00,
    .serial = "ZIGGOLO-0001",
    .device_capabilities = UsbDevice.device_capabilities,
}, &.{usb.Configuration(
    .{ .attributes = .{ .self_powered = false }, .max_current_ma = 250 },
    .{
        .serial = usb.drivers.CDC{
            .itf_notifi_str = "Ziggolo CDC",
            .itf_data_str = "Ziggolo CDC Data",
        },
    },
)}) = .init;

fn usbWriteAll(bytes: []const u8) void {
    usb_device.poll(&usb_controller);
    const drivers = usb_controller.drivers() orelse return;
    var tx = bytes;
    var retries: u32 = 0;
    while (tx.len > 0 and retries < 200) : (retries += 1) {
        tx = tx[drivers.serial.write(tx)..];
        usb_device.poll(&usb_controller);
        if (tx.len > 0) time.sleep_us(250);
    }
    retries = 0;
    while (!drivers.serial.flush() and retries < 200) : (retries += 1) {
        usb_device.poll(&usb_controller);
        time.sleep_us(250);
    }
}

fn serviceUsbUntil(target_us: u64) void {
    while (time.get_time_since_boot().to_us() < target_us) {
        usb_device.poll(&usb_controller);
        time.sleep_us(500);
    }
}

pub fn main() !void {
    const pins = pin_config.apply();
    try pixel.init();

    // Initialize USB-CDC so Web Serial connects directly over USB-C
    usb_device = .init();

    // Also mirror telemetry on UART0 (GP0/GP1 @ 115200 baud)
    const uart0 = rp2xxx.uart.instance.num(0);
    uart0.apply(.{
        .baud_rate = 115200,
        .clock_config = rp2xxx.clock_config,
    });
    var uart_writer = uart0.writer(.no_deadline, &.{});

    const i2c1 = rp2xxx.i2c.instance.num(1);
    i2c1.apply(.{
        .clock_config = rp2xxx.clock_config,
        .baud_rate = 100_000,
    });

    const bh_addr: rp2xxx.i2c.Address = @fromBackingInt(BH1750_ADDR);
    const bme_addr: rp2xxx.i2c.Address = @fromBackingInt(BME280_ADDR);

    var light_sensor: ?bh1750_mod.BH1750 = null;
    var env_sensor: ?bme280_mod.BME280 = null;
    var led_state = false;
    var line_buf: [256]u8 = undefined;

    while (true) {
        const start = time.get_time_since_boot().to_us();
        led_state = !led_state;
        pins.led.put(if (led_state) 1 else 0);

        const starting_light = light_sensor == null;
        const starting_env = env_sensor == null;
        if (starting_light) {
            light_sensor = bh1750_mod.BH1750.init(i2c1, bh_addr) catch null;
        }
        if (starting_env) {
            env_sensor = bme280_mod.BME280.init(i2c1, bme_addr) catch null;
        }

        // First conversions overlap. Keep USB enumerating during startup/recovery.
        if (starting_light and light_sensor != null) {
            serviceUsbUntil(time.get_time_since_boot().to_us() + 180_000);
        } else if (starting_env and env_sensor != null) {
            serviceUsbUntil(time.get_time_since_boot().to_us() + 15_000);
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
        const rgb = @import("status.zig").color(lux_opt, if (env_opt) |env| env.temp_c else null, LUX_DARK_THRESHOLD, TEMP_WARN_C);
        pixel.show(rgb);

        // Emit explicit JSON nulls when a sensor is disconnected/NACKing
        var line_writer: std.Io.Writer = .fixed(&line_buf);
        line_writer.print("{{\"t_ms\":{d},", .{t_ms}) catch {};
        if (env_opt) |env| {
            line_writer.print("\"temp_c\":{d:.2},\"hum_pct\":{d:.1},\"press_hpa\":{d:.2},", .{
                env.temp_c, env.hum_pct, env.press_hpa,
            }) catch {};
        } else {
            line_writer.writeAll("\"temp_c\":null,\"hum_pct\":null,\"press_hpa\":null,") catch {};
        }
        if (lux_opt) |lux| {
            line_writer.print("\"lux\":{d:.1},", .{lux}) catch {};
        } else {
            line_writer.writeAll("\"lux\":null,") catch {};
        }
        line_writer.print("\"led\":{},\"neopixel\":\"#{x:0>6}\",\"bh1750_ok\":{},\"bme280_ok\":{}}}\r\n", .{
            led_state, rgb, lux_opt != null, env_opt != null,
        }) catch {};

        const line = line_writer.buffered();
        usbWriteAll(line);
        uart_writer.interface.writeAll(line) catch {};

        serviceUsbUntil(start + @as(u64, POLL_INTERVAL_MS) * 1000);
    }
}
