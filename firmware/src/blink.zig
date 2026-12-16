//! Feather RP2350 board-only program. USB reports each change to the red LED.
const std = @import("std");
const microzig = @import("microzig");
const rp2xxx = microzig.hal;
const serial = @import("usb_serial.zig");

pub const std_options = microzig.std_options(.{});
pub const panic = microzig.panic;

comptime {
    _ = microzig.export_startup();
}

const pin_config = rp2xxx.pins.GlobalConfiguration{
    .GPIO7 = .{ .name = "led", .direction = .out },
};

pub fn main() !void {
    const pins = pin_config.apply();
    serial.init();
    var on = false;
    while (true) {
        const start = rp2xxx.time.get_time_since_boot().to_us();
        on = !on;
        pins.led.put(if (on) 1 else 0);
        var buf: [96]u8 = undefined;
        var line: std.Io.Writer = .fixed(&buf);
        try line.print("{{\"program\":\"blink\",\"t_ms\":{d},\"led\":{}}}\r\n", .{ start / 1000, on });
        serial.writeAll(line.buffered());
        serial.serviceUntil(start + 500_000);
    }
}
