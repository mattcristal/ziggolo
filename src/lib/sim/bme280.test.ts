import { describe, expect, test } from 'bun:test';
import { BME280Emulator, DEFAULT_BME280_CAL } from './bme280';

function u16le(lo: number, hi: number): number {
	return ((hi & 0xff) << 8) | (lo & 0xff);
}

function i16le(lo: number, hi: number): number {
	const v = u16le(lo, hi);
	return v >= 0x8000 ? v - 0x10000 : v;
}

describe('BME280Emulator', () => {
	test('returns chip ID 0x60 at register 0xD0', () => {
		const bme = new BME280Emulator();
		bme.write([0xd0]);
		const id = bme.read(1, { tempC: 23, humPct: 45, pressHpa: 1013 });
		expect(id).toEqual([0x60]);
	});

	test('exposes full factory calibration registers (0x88..0xA1 & 0xE1..0xE7)', () => {
		const bme = new BME280Emulator();
		const env = { tempC: 20, humPct: 50, pressHpa: 1013 };

		bme.write([0x88]);
		const c1 = bme.read(26, env);
		bme.write([0xe1]);
		const c2 = bme.read(7, env);

		expect(u16le(c1[0], c1[1])).toBe(DEFAULT_BME280_CAL.dig_T1);
		expect(i16le(c1[2], c1[3])).toBe(DEFAULT_BME280_CAL.dig_T2);
		expect(i16le(c1[4], c1[5])).toBe(DEFAULT_BME280_CAL.dig_T3);
		expect(u16le(c1[6], c1[7])).toBe(DEFAULT_BME280_CAL.dig_P1);
		expect(i16le(c1[8], c1[9])).toBe(DEFAULT_BME280_CAL.dig_P2);
		expect(i16le(c1[10], c1[11])).toBe(DEFAULT_BME280_CAL.dig_P3);
		expect(i16le(c1[12], c1[13])).toBe(DEFAULT_BME280_CAL.dig_P4);
		expect(i16le(c1[14], c1[15])).toBe(DEFAULT_BME280_CAL.dig_P5);
		expect(i16le(c1[16], c1[17])).toBe(DEFAULT_BME280_CAL.dig_P6);
		expect(i16le(c1[18], c1[19])).toBe(DEFAULT_BME280_CAL.dig_P7);
		expect(i16le(c1[20], c1[21])).toBe(DEFAULT_BME280_CAL.dig_P8);
		expect(i16le(c1[22], c1[23])).toBe(DEFAULT_BME280_CAL.dig_P9);
		expect(c1[25]).toBe(DEFAULT_BME280_CAL.dig_H1);

		expect(i16le(c2[0], c2[1])).toBe(DEFAULT_BME280_CAL.dig_H2);
		expect(c2[2]).toBe(DEFAULT_BME280_CAL.dig_H3);
		const digH4 = (((c2[3] << 24) >> 24) << 4) | (c2[4] & 0x0f);
		const digH5 = (((c2[5] << 24) >> 24) << 4) | ((c2[4] >> 4) & 0x0f);
		const digH6 = (c2[6] << 24) >> 24;
		expect(digH4).toBe(DEFAULT_BME280_CAL.dig_H4);
		expect(digH5).toBe(DEFAULT_BME280_CAL.dig_H5);
		expect(digH6).toBe(DEFAULT_BME280_CAL.dig_H6);
	});

	test('bit-packs signed negative dig_H4, dig_H5, and dig_H6 calibration coefficients accurately', () => {
		const bme = new BME280Emulator();
		bme.cal.dig_H4 = -100;
		bme.cal.dig_H5 = -55;
		bme.cal.dig_H6 = -12;

		bme.write([0xe1]);
		const c2 = bme.read(7, { tempC: 22, humPct: 50, pressHpa: 1013 });

		const digH4 = (((c2[3] << 24) >> 24) << 4) | (c2[4] & 0x0f);
		const digH5 = (((c2[5] << 24) >> 24) << 4) | ((c2[4] >> 4) & 0x0f);
		const digH6 = (c2[6] << 24) >> 24;
		expect(digH4).toBe(-100);
		expect(digH5).toBe(-55);
		expect(digH6).toBe(-12);
	});

	test('reads back control and status registers (0xF2..0xF5) and unmapped registers', () => {
		const bme = new BME280Emulator();
		const env = { tempC: 23, humPct: 50, pressHpa: 1013 };

		expect(bme.write([])).toBe(true);

		bme.write([0xf2, 0x05, 0xf4, 0x27, 0xf5, 0xa0]);
		bme.write([0xf2]);
		expect(bme.read(4, env)).toEqual([0x05, 0x00, 0x27, 0xa0]);

		// Unmapped register returns 0x00
		bme.write([0x00]);
		expect(bme.read(1, env)).toEqual([0x00]);
	});

	test('round-trips measurement burst across full operating range and extreme boundaries', () => {
		const bme = new BME280Emulator();
		const cases = [
			{ tempC: 23.4, humPct: 46.0, pressHpa: 1015.2 },
			{ tempC: -10.5, humPct: 20.0, pressHpa: 950.0 },
			{ tempC: 45.0, humPct: 92.0, pressHpa: 1045.0 },
			{ tempC: 0.0, humPct: 0.0, pressHpa: 850.0 },
			{ tempC: -40.0, humPct: 0.0, pressHpa: 300.0 },
			{ tempC: 85.0, humPct: 100.0, pressHpa: 1100.0 },
		];

		for (const target of cases) {
			bme.write([0xf7]);
			const burst = bme.read(8, target);
			expect(burst).toHaveLength(8);
			const decoded = BME280Emulator.decodeBurst(burst);
			expect(Math.abs(decoded.tempC - target.tempC)).toBeLessThan(0.05);
			expect(Math.abs(decoded.pressHpa - target.pressHpa)).toBeLessThan(0.2);
			expect(Math.abs(decoded.humPct - target.humPct)).toBeLessThan(0.5);
		}
	});

	test('clamps out-of-range physical inputs and supports partial burst reads (e.g. 0xFA..0xFC)', () => {
		const bme = new BME280Emulator();

		bme.write([0xf7]);
		const lowDecoded = BME280Emulator.decodeBurst(
			bme.read(8, { tempC: -99, humPct: -20, pressHpa: 100 })
		);
		expect(lowDecoded.tempC).toBeCloseTo(-40, 0);
		expect(lowDecoded.humPct).toBeCloseTo(0, 0);
		expect(lowDecoded.pressHpa).toBeCloseTo(300, 0);

		bme.write([0xf7]);
		const highDecoded = BME280Emulator.decodeBurst(
			bme.read(8, { tempC: 150, humPct: 140, pressHpa: 1500 })
		);
		expect(highDecoded.tempC).toBeCloseTo(85, 0);
		expect(highDecoded.humPct).toBeCloseTo(100, 0);
		expect(highDecoded.pressHpa).toBeCloseTo(1100, 0);

		// Partial read starting at temp_msb (0xFA) matches bytes [3..5] of full 0xF7 burst
		const env = { tempC: 24.5, humPct: 50, pressHpa: 1013.25 };
		bme.write([0xf7]);
		const full = bme.read(8, env);
		bme.write([0xfa]);
		const tempOnly = bme.read(3, env);
		expect(tempOnly).toEqual(full.slice(3, 6));
	});

	test('guards against division by zero in compensatePressure when dig_P1 is 0', () => {
		const zeroCal = { ...DEFAULT_BME280_CAL, dig_P1: 0 };
		expect(BME280Emulator.compensatePressure(500000, 120000, zeroCal)).toBe(0);
	});

	test('supports soft reset register 0xE0 = 0xB6', () => {
		const bme = new BME280Emulator();
		bme.write([0xf2, 0x01, 0xf4, 0x27, 0xf5, 0xa0]);
		expect(bme.ctrlHum).toBe(0x01);
		expect(bme.ctrlMeas).toBe(0x27);
		expect(bme.config).toBe(0xa0);

		bme.write([0xe0, 0xb6]);
		expect(bme.ctrlHum).toBe(0x00);
		expect(bme.ctrlMeas).toBe(0x00);
		expect(bme.config).toBe(0x00);
	});
});
