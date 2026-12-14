import { describe, expect, test } from 'bun:test';
import { BH1750Emulator } from './bh1750';

describe('BH1750Emulator', () => {
	test('returns zeros while powered down or unconfigured', () => {
		const bh = new BH1750Emulator();
		expect(bh.read(2, 500)).toEqual([0x00, 0x00]);
		expect(bh.read(1, 500)).toEqual([0x00]);

		bh.write([0x01]); // power on, no mode yet
		expect(bh.poweredOn).toBe(true);
		expect(bh.read(2, 500)).toEqual([0x00, 0x00]);
	});

	test('encodes and decodes lux in Continuous High-Res Mode (0x10)', () => {
		const bh = new BH1750Emulator();
		expect(bh.write([0x01, 0x10])).toBe(true);

		const bytes = bh.read(2, 640);
		expect(bytes).toHaveLength(2);
		const decoded = BH1750Emulator.rawToLux(bytes[0], bytes[1]);
		expect(Math.abs(decoded - 640)).toBeLessThanOrEqual(1);

		// Supports 1-byte reads (e.g. I2C bus scan probe)
		expect(bh.read(1, 640)).toEqual([bytes[0]]);
	});

	test('uses 2.4x scale in High-Res Mode 2 (0x11 and one-time 0x21)', () => {
		for (const opcode of [0x11, 0x21]) {
			const bh = new BH1750Emulator();
			bh.write([0x01, opcode]);
			expect(bh.mode).toBe(opcode);

			const bytes = bh.read(2, 125.5);
			const decoded = BH1750Emulator.rawToLux(bytes[0], bytes[1], true);
			expect(Math.abs(decoded - 125.5)).toBeLessThanOrEqual(0.5);
		}
	});

	test('supports Low-Res (0x13) and One-Time (0x20, 0x23) opcodes', () => {
		for (const opcode of [0x13, 0x20, 0x23]) {
			const bh = new BH1750Emulator();
			bh.write([opcode]);
			expect(bh.poweredOn).toBe(true);
			expect(bh.mode).toBe(opcode);

			const bytes = bh.read(2, 300);
			const decoded = BH1750Emulator.rawToLux(bytes[0], bytes[1]);
			expect(Math.abs(decoded - 300)).toBeLessThanOrEqual(1);
		}
	});

	test('handles power down (0x00), data reset (0x07), empty write, unknown opcode, and full reset()', () => {
		const bh = new BH1750Emulator();
		expect(bh.write([])).toBe(true);

		bh.write([0x01, 0x10]);
		expect(bh.read(2, 400)).not.toEqual([0x00, 0x00]);

		// Reset data register (0x07) and unknown opcode (0xFF) preserve powered state and mode
		bh.write([0x07, 0xff]);
		expect(bh.poweredOn).toBe(true);
		expect(bh.mode).toBe(0x10);

		// Power down (0x00) stops readings until powered back on (0x01)
		bh.write([0x00]);
		expect(bh.poweredOn).toBe(false);
		expect(bh.read(2, 400)).toEqual([0x00, 0x00]);

		bh.write([0x01]);
		expect(bh.poweredOn).toBe(true);
		expect(BH1750Emulator.rawToLux(...(bh.read(2, 400) as [number, number]))).toBeCloseTo(400, 0);

		// Full reset clears both power and mode
		bh.reset();
		expect(bh.poweredOn).toBe(false);
		expect(bh.mode).toBe(0x00);
		expect(bh.read(2, 400)).toEqual([0x00, 0x00]);
	});

	test('clamps negative and out-of-range lux cleanly', () => {
		const bh = new BH1750Emulator();
		bh.write([0x01, 0x10]);

		expect(BH1750Emulator.rawToLux(...(bh.read(2, -50) as [number, number]))).toBe(0);
		expect(bh.read(2, 100000)).toEqual([0xff, 0xff]);
	});
});
