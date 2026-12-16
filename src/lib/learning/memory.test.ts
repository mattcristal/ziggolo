import { expect, test } from 'bun:test';
import { advance, byteView, measure, predictions, weights, type Counter } from './memory';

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
