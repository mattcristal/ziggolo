import type { TelemetrySample } from '$lib/sim/types';

export const steps = [
	'Gather your parts', 'Connect the sensors', 'Get the board program',
	'Install the program', 'Connect over USB', 'Check your first readings'
];

export const blinkFile = 'ziggolo-blink.uf2';

export const lightAddresses = ['23', '5c'] as const;
export const weatherAddresses = ['77', '76'] as const;

export function firmwareFile(light: typeof lightAddresses[number], weather: typeof weatherAddresses[number]) {
	return `ziggolo-${light}-${weather}.uf2`;
}

export function boardReadings(sample: TelemetrySample | null, now: number) {
	if (sample?.source !== 'serial') return null;
	if (now - sample.timestamp > 5000) return { stale: true, light: null, weather: null };
	return {
		stale: false,
		light: sample.bh1750_ok ? sample.lux : null,
		weather: sample.bme280_ok ? sample.temp_c : null,
	};
}
