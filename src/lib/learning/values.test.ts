import { expect, test } from 'bun:test';
import { encodeNumber, type NumberType } from './values';

test('integer payloads are low-byte first and respect signed limits', () => {
	for (const [type, min, max] of [
		['i8', -128, 127], ['i16', -32768, 32767], ['u8', 0, 255],
		['u16', 0, 65535], ['u32', 0, 4294967295]
	] as const) {
		expect(encodeNumber(min, type).stored).toBe(min);
		expect(encodeNumber(max, type).stored).toBe(max);
		for (const invalid of [min - 1, max + 1, 0.1, undefined, NaN, Infinity]) {
			expect(encodeNumber(invalid, type).bytes).toBeUndefined();
		}
	}
	const hex = (n: number, type: NumberType) => encodeNumber(n, type).bytes?.map(b => b.hex);
	expect(hex(-5, 'i8')).toEqual(['0xFB']);
	expect(hex(-1, 'i16')).toEqual(['0xFF', '0xFF']);
	expect(hex(640, 'u16')).toEqual(['0x80', '0x02']);
	expect(hex(800, 'u32')).toEqual(['0x20', '0x03', '0x00', '0x00']);
});

test('f32 models decimal rounding and rejects nonfinite results', () => {
	expect(encodeNumber(23.4, 'f32').stored).toBe(Math.fround(23.4));
	expect(encodeNumber(25, 'f32').bytes?.map(b => b.hex)).toEqual(['0x00','0x00','0xC8','0x41']);
	expect(encodeNumber(1e40, 'f32').error).toBeTruthy();
});
