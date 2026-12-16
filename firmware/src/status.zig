const std = @import("std");

pub fn color(lux: ?f32, temp: ?f32, dark: f32, warn: f32) u24 {
    if (lux == null and temp == null) return 0xf43f5e;
    if (temp != null and temp.? >= warn) return 0xff4444;
    if (lux != null and lux.? < dark) return 0x6c63ff;
    return 0x10d694;
}

// PIO shifts from bit 31, green first, then red and blue.
pub fn grb(rgb: u24) u32 {
    const c: u32 = rgb;
    return ((c & 0xff00) << 16) | (c & 0xff0000) | ((c & 0xff) << 8);
}

test "dashboard boundaries and GRB alignment" {
    try std.testing.expectEqual(0x10d694, color(80, 27, 80, 28));
    try std.testing.expectEqual(0xff4444, color(10, 28, 80, 28));
    try std.testing.expectEqual(0x6c63ff, color(0, null, 80, 28));
    try std.testing.expectEqual(0x10d694, color(null, 22, 80, 28));
    try std.testing.expectEqual(0xf43f5e, color(null, null, 80, 28));
    try std.testing.expectEqual(0xd6109400, grb(0x10d694));
}
