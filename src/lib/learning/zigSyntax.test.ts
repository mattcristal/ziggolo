import { expect, test } from 'bun:test';
import { inspectFirmware } from '../sim/firmwareParser';
import { FIRMWARE_EXAMPLES } from '../sim/presets';
import { blinkProgram } from './blink';
import { ledParts, settingParts } from './zigSyntax';

test('the first instruction after the loop header matches the LED explanation', () => {
	const { steps, loopStart } = blinkProgram(500, false);
	expect(steps[loopStart - 1].code.trim()).toBe('while (true) {');
	expect(steps[loopStart].code.trim()).toBe(ledParts.map(([code]) => code).join(''));
	expect(steps[loopStart].on).toBeTrue();
});

test('syntax help matches each template setting and follows edits', () => {
	for (const { code } of FIRMWARE_EXAMPLES) {
		const { settings } = inspectFirmware(code);
		expect(settings.length).toBeGreaterThan(0);
		for (const { name, raw, line } of settings) {
			const parts = settingParts(name, raw);
			expect(parts.every(([, meaning]) => meaning.length > 0)).toBeTrue();
			expect(parts.map(([token]) => token).join('')).toBe(
				code.split('\n')[line - 1].split('//')[0].replaceAll(' ', '')
			);
		}
	}
	expect(settingParts('LUX_DARK_THRESHOLD', '700.5').at(-2)?.[0]).toBe('700.5');
});
