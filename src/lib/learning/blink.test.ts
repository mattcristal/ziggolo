import { expect, test } from 'bun:test';
import { blinkProgram } from './blink';

test('each nonblank source line has its own explanation and highlight', () => {
	for (const shortcut of [false, true]) {
		const { source, steps } = blinkProgram(500, shortcut);
		const lines = source.split('\n');
		expect(steps.map(s => s.code)).toEqual(lines.filter(Boolean));
		for (const step of steps) {
			expect(step.why).toBeTruthy();
			expect(source.slice(step.from, step.to)).toBe(lines[step.line - 1]);
		}
		expect(source).toContain('microzig.export_startup()');
		expect(source).toContain('.GPIO7');
	}
});

test('the LED stays on through the first wait and off through the second', () => {
	for (const delay of [250, 500, 1000] as const) {
		const { steps, loopStart } = blinkProgram(delay, false);
		const loop = steps.slice(loopStart, -2);
		const wait = 'time.sleep_ms(' + delay + ');';
		expect(loop.map(s => s.code.trim())).toEqual(['pins.led.put(1);', wait, 'pins.led.put(0);', wait]);
		expect(loop.map(s => s.on)).toEqual([true, true, false, false]);
		const short = blinkProgram(delay, true);
		expect(short.steps.slice(short.loopStart, -2).map(s => s.code.trim())).toEqual(['pins.led.toggle();', wait]);
	}
});
