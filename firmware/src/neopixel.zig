const hal = @import("microzig").hal;
const pio = hal.pio.num(0);

// Timing from the WS2812 example in MicroZig's PIO assembler tests.
// Ten cycles at 8 MHz per bit. OUT stalls low once the FIFO empties,
// leaving the line low for the reset interval between sensor polls.
const program = blk: {
    @setEvalBranchQuota(20000);
    break :blk hal.pio.assemble(
        \\.program pixel
        \\.side_set 1
        \\.wrap_target
        \\bitloop:
        \\    out x, 1 side 0 [2]
        \\    jmp !x zero side 1 [1]
        \\    jmp bitloop side 1 [4]
        \\zero:
        \\    nop side 0 [4]
        \\.wrap
    , .{}).get_program_by_name("pixel");
};

pub fn init() !void {
    const pin = hal.gpio.num(21);
    try pio.sm_set_pindir(.sm0, pin, 1, .out);
    try pio.sm_load_and_start_program(.sm0, program, .{
        .clkdiv = .from_float(@as(f32, @floatFromInt(hal.clock_config.sys.?.frequency())) / 8_000_000),
        .pin_mappings = .{ .side_set = .single(pin) },
        .shift = .{ .out_shiftdir = .left, .autopull = true, .pull_threshold = 24 },
    });
    pio.sm_set_enabled(.sm0, true);
}

pub fn show(rgb: u24) void {
    pio.sm_write(.sm0, @import("status.zig").grb(rgb));
}
