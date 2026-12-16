//! Minimal Bosch BME280 I2C driver (Temperature, Humidity, Barometric Pressure)
const microzig = @import("microzig");
const rp2xxx = microzig.hal;

pub const DEFAULT_ADDR: rp2xxx.i2c.Address = @fromBackingInt(0x76);
pub const ALT_ADDR: rp2xxx.i2c.Address = @fromBackingInt(0x77);
pub const CHIP_ID: u8 = 0x60;

pub const Reading = struct {
    temp_c: f32,
    press_hpa: f32,
    hum_pct: f32,
};

pub const Calibration = struct {
    dig_T1: u16,
    dig_T2: i16,
    dig_T3: i16,
    dig_P1: u16,
    dig_P2: i16,
    dig_P3: i16,
    dig_P4: i16,
    dig_P5: i16,
    dig_P6: i16,
    dig_P7: i16,
    dig_P8: i16,
    dig_P9: i16,
    dig_H1: u8,
    dig_H2: i16,
    dig_H3: u8,
    dig_H4: i16,
    dig_H5: i16,
    dig_H6: i8,
};

pub const BME280 = struct {
    i2c: rp2xxx.i2c.I2C,
    addr: rp2xxx.i2c.Address = DEFAULT_ADDR,
    cal: Calibration,

    pub fn init(i2c: rp2xxx.i2c.I2C, addr: rp2xxx.i2c.Address) !BME280 {
        var id: [1]u8 = undefined;
        try i2c.write_then_read_blocking(addr, &.{0xD0}, &id, .from_ms(10));
        if (id[0] != CHIP_ID) return error.UnexpectedChipId;

        var c1: [26]u8 = undefined;
        try i2c.write_then_read_blocking(addr, &.{0x88}, &c1, .from_ms(10));
        var c2: [7]u8 = undefined;
        try i2c.write_then_read_blocking(addr, &.{0xE1}, &c2, .from_ms(10));

        const cal = Calibration{
            .dig_T1 = u16le(c1[0], c1[1]),
            .dig_T2 = i16le(c1[2], c1[3]),
            .dig_T3 = i16le(c1[4], c1[5]),
            .dig_P1 = u16le(c1[6], c1[7]),
            .dig_P2 = i16le(c1[8], c1[9]),
            .dig_P3 = i16le(c1[10], c1[11]),
            .dig_P4 = i16le(c1[12], c1[13]),
            .dig_P5 = i16le(c1[14], c1[15]),
            .dig_P6 = i16le(c1[16], c1[17]),
            .dig_P7 = i16le(c1[18], c1[19]),
            .dig_P8 = i16le(c1[20], c1[21]),
            .dig_P9 = i16le(c1[22], c1[23]),
            .dig_H1 = c1[25],
            .dig_H2 = i16le(c2[0], c2[1]),
            .dig_H3 = c2[2],
            .dig_H4 = (@as(i16, @as(i8, @bitCast(c2[3]))) << 4) | (@as(i16, c2[4]) & 0x0F),
            .dig_H5 = (@as(i16, @as(i8, @bitCast(c2[5]))) << 4) | (@as(i16, c2[4]) >> 4),
            .dig_H6 = @bitCast(c2[6]),
        };

        // Per Bosch BME280 datasheet §5.4.6, write config (0xF5) while in sleep mode
        // before entering Normal mode via ctrl_meas (0xF4), and write ctrl_hum (0xF2)
        // before ctrl_meas (0xF4) so humidity oversampling takes effect.
        try i2c.write_blocking(addr, &.{ 0xF5, 0x20 }, .from_ms(10)); // t_sb = 62.5ms, filter off
        try i2c.write_blocking(addr, &.{ 0xF2, 0x01 }, .from_ms(10)); // Humidity oversampling 1x
        try i2c.write_blocking(addr, &.{ 0xF4, 0x27 }, .from_ms(10)); // Temp/Press 1x, Normal mode

        return BME280{ .i2c = i2c, .addr = addr, .cal = cal };
    }

    pub fn read(self: BME280) !Reading {
        var raw: [8]u8 = undefined;
        try self.i2c.write_then_read_blocking(self.addr, &.{0xF7}, &raw, .from_ms(10));

        // Uses single-precision f32 to leverage RP2350 Cortex-M33 hardware FPU
        // instead of pulling in soft-float f64 routines.
        const adc_p: f32 = @floatFromInt((@as(u32, raw[0]) << 12) | (@as(u32, raw[1]) << 4) | (raw[2] >> 4));
        const adc_t: f32 = @floatFromInt((@as(u32, raw[3]) << 12) | (@as(u32, raw[4]) << 4) | (raw[5] >> 4));
        const adc_h: f32 = @floatFromInt((@as(u32, raw[6]) << 8) | raw[7]);

        const c = self.cal;
        const t1: f32 = @floatFromInt(c.dig_T1);
        const t2: f32 = @floatFromInt(c.dig_T2);
        const t3: f32 = @floatFromInt(c.dig_T3);

        const tvar1 = (adc_t / 16384.0 - t1 / 1024.0) * t2;
        const tvar2 = (adc_t / 131072.0 - t1 / 8192.0) * (adc_t / 131072.0 - t1 / 8192.0) * t3;
        const t_fine = tvar1 + tvar2;
        const temp_c = t_fine / 5120.0;

        var pvar1 = t_fine / 2.0 - 64000.0;
        var pvar2 = pvar1 * pvar1 * @as(f32, @floatFromInt(c.dig_P6)) / 32768.0;
        pvar2 = pvar2 + pvar1 * @as(f32, @floatFromInt(c.dig_P5)) * 2.0;
        pvar2 = pvar2 / 4.0 + @as(f32, @floatFromInt(c.dig_P4)) * 65536.0;
        pvar1 = (@as(f32, @floatFromInt(c.dig_P3)) * pvar1 * pvar1 / 524288.0 + @as(f32, @floatFromInt(c.dig_P2)) * pvar1) / 524288.0;
        pvar1 = (1.0 + pvar1 / 32768.0) * @as(f32, @floatFromInt(c.dig_P1));

        var press_hpa: f32 = 0.0;
        if (pvar1 != 0.0) {
            var p = 1048576.0 - adc_p;
            p = (p - pvar2 / 4096.0) * 6250.0 / pvar1;
            pvar1 = @as(f32, @floatFromInt(c.dig_P9)) * p * p / 2147483648.0;
            pvar2 = p * @as(f32, @floatFromInt(c.dig_P8)) / 32768.0;
            press_hpa = (p + (pvar1 + pvar2 + @as(f32, @floatFromInt(c.dig_P7))) / 16.0) / 100.0;
        }

        var h = t_fine - 76800.0;
        h = (adc_h - (@as(f32, @floatFromInt(c.dig_H4)) * 64.0 + @as(f32, @floatFromInt(c.dig_H5)) / 16384.0 * h)) *
            (@as(f32, @floatFromInt(c.dig_H2)) / 65536.0 * (1.0 + @as(f32, @floatFromInt(c.dig_H6)) / 67108864.0 * h * (1.0 + @as(f32, @floatFromInt(c.dig_H3)) / 67108864.0 * h)));
        h = h * (1.0 - @as(f32, @floatFromInt(c.dig_H1)) * h / 524288.0);
        if (h > 100.0) h = 100.0;
        if (h < 0.0) h = 0.0;

        return Reading{
            .temp_c = @round(temp_c * 100) / 100,
            .press_hpa = press_hpa,
            .hum_pct = h,
        };
    }
};

fn u16le(lo: u8, hi: u8) u16 {
    return (@as(u16, hi) << 8) | lo;
}

fn i16le(lo: u8, hi: u8) i16 {
    return @bitCast(u16le(lo, hi));
}
