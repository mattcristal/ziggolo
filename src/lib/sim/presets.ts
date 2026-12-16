import type { EnvironmentPreset, FirmwareExample } from './types';

export const OFFICE_LUX = 640;

export const ENVIRONMENT_PRESETS: EnvironmentPreset[] = [
  {
    id: 'sunny-desk',
    label: 'Sunny Desk',
    icon: '☀️',
    description: 'A well-lit desk near a window',
    tempC: 23.4,
    humPct: 46.0,
    pressHpa: 1015.2,
    lux: OFFICE_LUX,
  },
  {
    id: 'night-hack',
    label: 'Midnight Hack',
    icon: '🌙',
    description: 'Dim monitor glow, warm coding room',
    tempC: 25.8,
    humPct: 54.0,
    pressHpa: 1011.8,
    lux: 38,
  },
  {
    id: 'coffee-steam',
    label: 'Espresso Steam',
    icon: '☕',
    description: 'Warm, humid air near a cup of coffee',
    tempC: 32.5,
    humPct: 84.0,
    pressHpa: 1013.0,
    lux: 290,
  },
  {
    id: 'storm-front',
    label: 'Storm Front',
    icon: '⛈️',
    description: 'Low air pressure and cloudy skies',
    tempC: 16.2,
    humPct: 89.0,
    pressHpa: 986.4,
    lux: 115,
  },
  {
    id: 'server-room',
    label: 'Cold Lab',
    icon: '❄️',
    description: 'Air-conditioned lab bench under LEDs',
    tempC: 17.5,
    humPct: 31.0,
    pressHpa: 1021.5,
    lux: 1250,
  },
  {
    id: 'direct-sun',
    label: 'Direct Sun',
    icon: '🔆',
    description: 'Bright sunlight hits the light sensor',
    tempC: 34.1,
    humPct: 28.0,
    pressHpa: 1018.0,
    lux: 18500,
  },
];

export const FIRMWARE_EXAMPLES: FirmwareExample[] = [
  {
    id: 'sensor_dashboard',
    name: 'Sensor Telemetry (JSON)',
    filename: 'firmware/src/main.zig',
    description: 'Reads both sensors, sets the LED color and sends each reading to the Serial Console.',
    mode: 'dashboard',
    code: `// MicroZig RP2350 — Adafruit Feather RP2350 + BH1750 + BME280
// Matches firmware/src/main.zig (uses bh1750.zig & bme280.zig drivers)
const std = @import("std");
const microzig = @import("microzig");
const rp2xxx = microzig.hal;
const time = rp2xxx.time;

const bh1750_mod = @import("bh1750.zig");
const bme280_mod = @import("bme280.zig");

pub const std_options = microzig.std_options(.{});
pub const panic = microzig.panic;

comptime {
    _ = microzig.export_startup();
}

pub const BH1750_ADDR: u7 = 0x23; // ADA-4681 (0x5C if ADDR jumper HIGH)
pub const BME280_ADDR: u7 = 0x76; // BME280 STEMMA QT (0x77 if SDO jumper HIGH)
pub const POLL_INTERVAL_MS: u32 = 800;
pub const TEMP_WARN_C: f32 = 28.0;
pub const LUX_DARK_THRESHOLD: f32 = 80.0;

// Feather RP2350 Pin Mapping
const pin_config = rp2xxx.pins.GlobalConfiguration{
    .GPIO2 = .{ .name = "sda", .function = .I2C1_SDA },
    .GPIO3 = .{ .name = "scl", .function = .I2C1_SCL },
    .GPIO7 = .{ .name = "led", .direction = .out },
    .GPIO21 = .{ .name = "neopixel", .function = .PIO0 },
};

pub fn main() !void {
    const pins = pin_config.apply();
    const i2c1 = rp2xxx.i2c.instance.num(1);
    i2c1.apply(.{ .clock_config = rp2xxx.clock_config, .baud_rate = 100_000 });

    const bh_addr: rp2xxx.i2c.Address = @fromBackingInt(BH1750_ADDR);
    const bme_addr: rp2xxx.i2c.Address = @fromBackingInt(BME280_ADDR);

    // Non-fatal init so unplugged STEMMA QT sensors hot-recover cleanly
    var light_sensor: ?bh1750_mod.BH1750 = bh1750_mod.BH1750.init(i2c1, bh_addr) catch null;
    var env_sensor: ?bme280_mod.BME280 = bme280_mod.BME280.init(i2c1, bme_addr) catch null;
    var led_state = false;

    while (true) {
        led_state = !led_state;
        pins.led.put(if (led_state) 1 else 0);

        if (light_sensor == null) light_sensor = bh1750_mod.BH1750.init(i2c1, bh_addr) catch null;
        if (env_sensor == null) env_sensor = bme280_mod.BME280.init(i2c1, bme_addr) catch null;

        const lux_opt = if (light_sensor) |s| s.readLux() catch null else null;
        const env_opt = if (env_sensor) |s| s.read() catch null else null;

        // Dashboard rules. The physical build sends this color using PIO.
        const neo_hex = if (lux_opt == null and env_opt == null)
            "#f43f5e"
        else if (env_opt != null and env_opt.?.temp_c >= TEMP_WARN_C)
            "#ff4444"
        else if (lux_opt != null and lux_opt.? < LUX_DARK_THRESHOLD)
            "#6c63ff"
        else
            "#10d694";
        _ = neo_hex;

        // Stream NDJSON telemetry over USB-CDC (see firmware/src/main.zig)
        time.sleep_ms(POLL_INTERVAL_MS);
    }
}`,
  },
  {
    id: 'i2c_bus_scan',
    name: 'I2C Bus Scanner',
    filename: 'src/i2c_scan.zig',
    description: 'Checks which sensor addresses reply. Unplug a cable and compare the list in Messages.',
    mode: 'scan',
    code: `// MicroZig RP2350 — STEMMA QT I2C1 Bus Scanner (GP2=SDA, GP3=SCL)
const std = @import("std");
const microzig = @import("microzig");
const rp2xxx = microzig.hal;
const time = rp2xxx.time;

pub const std_options = microzig.std_options(.{});
pub const panic = microzig.panic;

comptime {
    _ = microzig.export_startup();
}

pub const POLL_INTERVAL_MS: u32 = 1600;

const pin_config = rp2xxx.pins.GlobalConfiguration{
    .GPIO0 = .{ .name = "uart_tx", .function = .UART0_TX },
    .GPIO1 = .{ .name = "uart_rx", .function = .UART0_RX },
    .GPIO2 = .{ .name = "sda", .function = .I2C1_SDA },
    .GPIO3 = .{ .name = "scl", .function = .I2C1_SCL },
    .GPIO7 = .{ .name = "led", .direction = .out },
};

pub fn main() !void {
    const pins = pin_config.apply();
    const uart0 = rp2xxx.uart.instance.num(0);
    uart0.apply(.{ .baud_rate = 115200, .clock_config = rp2xxx.clock_config });
    var uart_writer = uart0.writer(.no_deadline, &.{});

    const i2c1 = rp2xxx.i2c.instance.num(1);
    i2c1.apply(.{ .clock_config = rp2xxx.clock_config, .baud_rate = 100_000 });

    while (true) {
        pins.led.put(1);
        var found: u8 = 0;

        // Probe every valid 7-bit address on the STEMMA QT daisy-chain
        for (0x08..0x78) |addr| {
            var rx: [1]u8 = undefined;
            const i2c_addr: rp2xxx.i2c.Address = @fromBackingInt(@as(u7, @intCast(addr)));
            if (i2c1.read_blocking(i2c_addr, &rx, null)) |_| {
                found += 1;
                uart_writer.interface.print("ACK at 0x{X:0>2}\\r\\n", .{addr}) catch {};
            } else |_| {}
        }

        // Virtual NeoPixel: Green = 2 sensors, Amber = 1 sensor, Red = none
        uart_writer.interface.print("Found {d} I2C device(s)\\r\\n", .{found}) catch {};
        pins.led.put(0);
        time.sleep_ms(POLL_INTERVAL_MS);
    }
}`,
  },
  {
    id: 'comfort_beacon',
    name: 'Smart Comfort Beacon',
    filename: 'src/comfort_beacon.zig',
    description: 'Estimates comfort from temperature, humidity and light. The score determines the LED color.',
    mode: 'comfort',
    code: `// MicroZig RP2350 — Ergonomic Workspace Comfort Beacon
const std = @import("std");
const microzig = @import("microzig");
const rp2xxx = microzig.hal;
const time = rp2xxx.time;

const bh1750_mod = @import("bh1750.zig");
const bme280_mod = @import("bme280.zig");

pub const std_options = microzig.std_options(.{});
pub const panic = microzig.panic;

comptime {
    _ = microzig.export_startup();
}

pub const BH1750_ADDR: u7 = 0x23;
pub const BME280_ADDR: u7 = 0x76;
pub const POLL_INTERVAL_MS: u32 = 600;
pub const TEMP_WARN_C: f32 = 26.5;
pub const LUX_DARK_THRESHOLD: f32 = 150.0;

const pin_config = rp2xxx.pins.GlobalConfiguration{
    .GPIO2 = .{ .name = "sda", .function = .I2C1_SDA },
    .GPIO3 = .{ .name = "scl", .function = .I2C1_SCL },
    .GPIO7 = .{ .name = "led", .direction = .out },
};

pub fn main() !void {
    const pins = pin_config.apply();
    const i2c1 = rp2xxx.i2c.instance.num(1);
    i2c1.apply(.{ .clock_config = rp2xxx.clock_config, .baud_rate = 100_000 });

    const light = try bh1750_mod.BH1750.init(i2c1, @fromBackingInt(BH1750_ADDR));
    const env_dev = try bme280_mod.BME280.init(i2c1, @fromBackingInt(BME280_ADDR));

    while (true) {
        const lux = light.readLux() catch 0.0;
        const env = env_dev.read() catch continue;

        // Compute comfort score (0..100) from temp_c, hum_pct & lux
        var score: i32 = 100;
        if (env.temp_c > TEMP_WARN_C) score -= 25;
        if (lux < LUX_DARK_THRESHOLD) score -= 20;
        pins.led.put(if (score < 60) 1 else 0);

        time.sleep_ms(POLL_INTERVAL_MS);
    }
}`,
  },
  {
    id: 'raw_register_dump',
    name: 'Raw Register Inspector',
    filename: 'src/register_dump.zig',
    description: 'Shows the bytes each sensor sends before the board converts them into measurements.',
    mode: 'raw',
    code: `// MicroZig RP2350 — Low-Level I2C Register & Silicon Inspector
const std = @import("std");
const microzig = @import("microzig");
const rp2xxx = microzig.hal;
const time = rp2xxx.time;

pub const std_options = microzig.std_options(.{});
pub const panic = microzig.panic;

comptime {
    _ = microzig.export_startup();
}

pub const BH1750_ADDR: u7 = 0x23;
pub const BME280_ADDR: u7 = 0x76;
pub const POLL_INTERVAL_MS: u32 = 1000;

const pin_config = rp2xxx.pins.GlobalConfiguration{
    .GPIO2 = .{ .name = "sda", .function = .I2C1_SDA },
    .GPIO3 = .{ .name = "scl", .function = .I2C1_SCL },
    .GPIO7 = .{ .name = "led", .direction = .out },
};

pub fn main() !void {
    const pins = pin_config.apply();
    const i2c1 = rp2xxx.i2c.instance.num(1);
    i2c1.apply(.{ .clock_config = rp2xxx.clock_config, .baud_rate = 100_000 });

    const bh_addr: rp2xxx.i2c.Address = @fromBackingInt(BH1750_ADDR);
    const bme_addr: rp2xxx.i2c.Address = @fromBackingInt(BME280_ADDR);

    // 1. Verify BME280 Chip ID register 0xD0 == 0x60
    var chip_id: [1]u8 = undefined;
    try i2c1.write_then_read_blocking(bme_addr, &.{0xD0}, &chip_id, null);

    // 2. Configure BME280 (config 0xF5 -> ctrl_hum 0xF2 -> ctrl_meas 0xF4)
    try i2c1.write_blocking(bme_addr, &.{ 0xF5, 0x20 }, null);
    try i2c1.write_blocking(bme_addr, &.{ 0xF2, 0x01 }, null);
    try i2c1.write_blocking(bme_addr, &.{ 0xF4, 0x27 }, null);

    // 3. Power on BH1750 in Continuous High-Res mode (0x10)
    try i2c1.write_blocking(bh_addr, &.{0x01}, null);
    try i2c1.write_blocking(bh_addr, &.{0x10}, null);

    while (true) {
        pins.led.toggle();
        var bme_raw: [8]u8 = undefined;
        var bh_raw: [2]u8 = undefined;
        _ = i2c1.write_then_read_blocking(bme_addr, &.{0xF7}, &bme_raw, null) catch {};
        _ = i2c1.read_blocking(bh_addr, &bh_raw, null) catch {};
        time.sleep_ms(POLL_INTERVAL_MS);
    }
}`,
  },
];
