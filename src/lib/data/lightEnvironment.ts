import { OFFICE_LUX } from '$lib/sim/presets';

export const GUIDED_LIGHT_PRESETS = [
	{ id: 'dark', label: 'Dark room', lux: 25 },
	{ id: 'office', label: 'Office', lux: OFFICE_LUX },
	{ id: 'sun', label: 'Bright sun', lux: 15000 },
] as const;

export const MAX_ROOM_LUX = 65535;

// Keep 1 lux steps around the usual indoor thresholds and coarser steps in daylight.
const sliderValues = [0];
for (const { end, step } of [
	{ end: 300, step: 1 },
	{ end: 2000, step: 5 },
	{ end: 10000, step: 25 },
	{ end: 25000, step: 100 },
	{ end: 65500, step: 250 },
]) {
	for (let lux = sliderValues[sliderValues.length - 1] + step; lux <= end; lux += step) {
		sliderValues.push(lux);
	}
}
sliderValues.push(MAX_ROOM_LUX);

export const LIGHT_SLIDER_MAX = sliderValues.length - 1;

export function luxToSlider(lux: number): number {
	const upper = sliderValues.findIndex((value) => value >= lux);
	if (upper < 0) return LIGHT_SLIDER_MAX;
	if (upper === 0 || sliderValues[upper] - lux <= lux - sliderValues[upper - 1]) return upper;
	return upper - 1;
}

export function sliderToLux(position: number): number {
	return sliderValues[position];
}

export function formatLuxValue(lux: number): string {
	return lux.toLocaleString(undefined, { maximumFractionDigits: 20 });
}

export function formatLux(lux: number): string {
	return `${formatLuxValue(lux)} lux`;
}
