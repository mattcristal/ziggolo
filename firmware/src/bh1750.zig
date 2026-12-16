//! Minimal BH1750FVI I2C driver for Adafruit BH1750 STEMMA QT (ADA-4681)
const microzig = @import("microzig");
const rp2xxx = microzig.hal;

pub const DEFAULT_ADDR: rp2xxx.i2c.Address = @fromBackingInt(0x23);
pub const ALT_ADDR: rp2xxx.i2c.Address = @fromBackingInt(0x5C);

pub const Cmd = struct {
    pub const power_down: u8 = 0x00;
    pub const power_on: u8 = 0x01;
    pub const reset: u8 = 0x07;
    pub const cont_high_res: u8 = 0x10; // 1 lx resolution, ~120 ms measurement time
    pub const cont_high_res2: u8 = 0x11; // 0.5 lx resolution
    pub const cont_low_res: u8 = 0x13; // 4 lx resolution
};

pub const BH1750 = struct {
    i2c: rp2xxx.i2c.I2C,
    addr: rp2xxx.i2c.Address = DEFAULT_ADDR,

    pub fn init(i2c: rp2xxx.i2c.I2C, addr: rp2xxx.i2c.Address) !BH1750 {
        const self = BH1750{ .i2c = i2c, .addr = addr };
        try self.i2c.write_blocking(self.addr, &.{Cmd.power_on}, .from_ms(10));
        try self.i2c.write_blocking(self.addr, &.{Cmd.cont_high_res}, .from_ms(10));
        return self;
    }

    pub fn readLux(self: BH1750) !f32 {
        var buf: [2]u8 = undefined;
        try self.i2c.read_blocking(self.addr, &buf, .from_ms(10));
        const raw: u16 = (@as(u16, buf[0]) << 8) | buf[1];
        const lux = @as(f32, @floatFromInt(raw)) / 1.2;
        return @round(lux * 10) / 10;
    }
};
