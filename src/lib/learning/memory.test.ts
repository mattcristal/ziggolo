import { expect, test } from 'bun:test';
import { advance, byteView, integerView, measure, predictions, weights, type Counter } from './memory';

test('all unsigned bytes round-trip in both bases with most significant bit first', () => {
	for (let n = 0; n < 256; n++) {
		const { binary, hex } = byteView(n);
		expect(binary).toMatch(/^[01]{8}$/);
		expect(hex).toMatch(/^0x[0-9A-F]{2}$/);
		expect(Number(hex)).toBe(n);
		expect(parseInt(binary, 2)).toBe(n);
		expect(weights.reduce<number>((sum, w, i) => sum + w * Number(binary[i]), 0)).toBe(n);
	}
});

test('practice readings come from the sensor and leave previous cycles intact', () => {
	const first = measure(640);
	expect(first.reply.transfer).toEqual({ sensor: 'light', direction: 'reply' });
	expect(measure(390).cycle.result.decision.rule).toBe('dark');
	expect(measure(400).cycle.result.decision.rule).toBe('default');
	expect(first.cycle.result.sample?.lux).toBe(640);
	for (let lux = 0; lux <= 1000; lux += 10) expect(measure(lux).brightness).toBe(lux);
});

test('complete loss stops measurements and startup initializes a fresh counter for every prediction', () => {
	const ready: Counter = { phase: 'ready', count: null };
	expect(advance(ready, 'tick')).toEqual(ready);
	const running = advance(advance(advance(ready, 'start'), 'tick'), 'tick');
	const off = advance(running, 'cut');
	expect(off).toEqual({ phase: 'off', count: null, before: 2 });
	expect(advance(off, 'tick')).toEqual(off);
	expect(advance(off, 'connect')).toEqual(off);
	if (off.phase !== 'off') throw new Error('Expected power loss');
	for (const prediction of predictions) {
		const boot = advance({ ...off, prediction }, 'connect');
		expect(boot).toEqual({ phase: 'restarted', count: 0, before: 2, prediction });
		expect(advance(boot, 'tick').count).toBe(1);
		expect(advance(boot, 'cut')).toEqual({ phase: 'off', count: null, before: 0 });
	}
});

test('the ninth bit is outside u8 and becomes part of u16 without changing the value', () => {
	for (const value of [0, 1, 128, 255, 256, 640, 32768, 65535]) {
		for (const width of [8, 16] as const) {
			const view = integerView(value, width)!;
			expect(view.fits).toBe(value < 2 ** width);
			expect(view.bytes.filter(b => !b.extra)).toHaveLength(width / 8);
			expect(parseInt(view.bytes.map(b => b.binary).join(''), 2)).toBe(value);
			expect(view.bytes.flatMap(b => b.places.filter((_, i) => b.binary[i] === '1'))
				.reduce((sum, n) => sum + n, 0)).toBe(value);
		}
	}
	expect(integerView(256, 8)?.needed).toBe(9);
	expect(integerView(256, 8)?.bytes[0]).toMatchObject({ extra: true, binary: '00000001' });
	expect(integerView(256, 16)?.bytes[0]).toMatchObject({ extra: false, binary: '00000001' });
});

test('out-of-range and incomplete readings never wrap or round', () => {
	for (const value of [undefined, NaN, -1, 1.5, 65536, Infinity]) expect(integerView(value, 16)).toBeNull();
});
