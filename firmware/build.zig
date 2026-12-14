const std = @import("std");
const microzig = @import("microzig");

const MicroBuild = microzig.MicroBuild(.{
    .rp2xxx = true,
});

pub fn build(b: *std.Build) void {
    const mz_dep = b.dependency("microzig", .{});
    const mb = MicroBuild.init(b, mz_dep) orelse return;

    const firmware = mb.add_firmware(.{
        .name = "ziggolo",
        // Adafruit Feather RP2350 uses the Raspberry Pi RP2350 (Cortex-M33, 8 MB flash).
        .target = mb.ports.rp2xxx.boards.adafruit.feather_rp2350,
        .optimize = .ReleaseSmall,
        .root_source_file = b.path("src/main.zig"),
    });

    // Produces zig-out/firmware/ziggolo.uf2 (drag-and-drop onto RP2350 USB drive)
    mb.install_firmware(firmware, .{});
    mb.install_firmware(firmware, .{ .format = .elf });
}
