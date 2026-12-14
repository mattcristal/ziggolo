import { describe, expect, test } from 'bun:test';
import { BH1750Emulator } from './bh1750';

describe('BH1750Emulator', () => {
	test('returns zeros while powered down or unconfigured', () => {
		const bh = new BH1750Emulator();
		expect(bh.read(2, 500)).toEqual([0x00, 0x00]);

		bh.write([0x01]); // power on, no mode yet
		expect(bh.read(2, 500)).toEqual([0x00, 0x00]);
	});

	test('encodes and decodes lux in Continuous High-Res Mode (0x10)', () => {
		const bh = new BH1750Emulator();
		bh.write([0x01, 0x10]);

		const bytes = bh.read(2, 640);
		expect(bytes).toHaveLength(2);
		const decoded = BH1750Emulator.rawToLux(bytes[0], bytes[1]);
		expect(Math.abs(decoded - 640)).toBeLessThanOrEqual(1);
	});

	test('uses 2.4x scale in High-Res Mode 2 (0x11)', () => {
		const bh = new BH1750Emulator();
		bh.write([0x01, 0x11]);

		const bytes = bh.read(2, 125.5);
		const decoded = BH1750Emulator.rawToLux(bytes[0], bytes[1], true);
		expect(Math.abs(decoded - 125.5)).toBeLessThanOrEqual(0.5);
	});

	test('clamps negative and out-of-range lux cleanly', () => {
		const bh = new BH1750Emulator();
		bh.write([0x01, 0x10]);

		expect(BH1750Emulator.rawToLux(...(bh.read(2, -50) as [number, number]))).toBe(0);
		expect(bh.read(2, 100000)).toEqual([0xff, 0xff]);
	});
});
