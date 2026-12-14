import { expect, test } from 'bun:test';
import { ENVIRONMENT_PRESETS } from '$lib/sim/presets';
import { LIGHT_STATES } from './environmentChannels';
import {
	formatLux,
	GUIDED_LIGHT_PRESETS,
	LIGHT_SLIDER_MAX,
	luxToSlider,
	MAX_ROOM_LUX,
	sliderToLux,
} from './lightEnvironment';

test('guided presets and environment presets are exact positions on the shared slider', () => {
	const values = [
		...GUIDED_LIGHT_PRESETS.map((preset) => preset.lux),
		...ENVIRONMENT_PRESETS.map((preset) => preset.lux),
		...LIGHT_STATES.map((state) => state.targetValue),
	];
	for (const lux of values) {
		expect(sliderToLux(luxToSlider(lux))).toBe(lux);
	}
	expect(formatLux(25)).toBe('25 lux');
	expect(formatLux(15000)).toBe(`${(15000).toLocaleString()} lux`);
});

test('slider reaches the full room brightness range with one-lux steps around the default threshold', () => {
	expect(sliderToLux(0)).toBe(0);
	expect(sliderToLux(LIGHT_SLIDER_MAX)).toBe(MAX_ROOM_LUX);
	expect(sliderToLux(luxToSlider(80) - 1)).toBe(79);
	expect(sliderToLux(luxToSlider(80) + 1)).toBe(81);
	for (let position = 1; position <= LIGHT_SLIDER_MAX; position += 1) {
		expect(sliderToLux(position)).toBeGreaterThan(sliderToLux(position - 1));
	}
});
