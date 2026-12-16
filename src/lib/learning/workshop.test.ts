import { expect, test } from 'bun:test';
import { resolveRoute, routeHash } from '../stores/navigation';
import type { TelemetrySample } from '../sim/types';
import { nextWorkshopStep, streaming, workshopLessons, workshopSteps } from './workshop';

test('workshop links round-trip and lead from the Zig lesson through hardware to the chip labs', () => {
	expect(new Set(workshopSteps).size).toBe(workshopSteps.length);
	expect(workshopLessons.map(item => item.id)).toEqual(workshopSteps.filter(id => id !== 'live'));
	for (const id of workshopSteps) {
		const hash = '#workshop/' + id;
		expect(routeHash(resolveRoute(hash))).toBe(hash);
	}
	expect(resolveRoute('#workshop/unknown')).toEqual({ view: 'welcome' });
	expect(nextWorkshopStep('program')).toBe('live');
	expect(nextWorkshopStep('live')).toBe('bus');
	expect(nextWorkshopStep('remember')).toBeUndefined();
});

const sample: TelemetrySample = {
	source: 'serial', t_ms: 800, timestamp: 2000, bh1750_ok: true, bme280_ok: true,
	lux: 0, temp_c: 0, press_hpa: 1010, hum_pct: 0, led: true, neopixel: '#6c63ff'
};

test('the workshop needs consecutive fresh reports with both sensors and all four values', () => {
	const second = { ...sample, timestamp: 2800, t_ms: 1600 };
	expect(streaming([sample], 3000)).toBeFalse();
	expect(streaming([sample, second], 3000)).toBeTrue();
	expect(streaming([sample, second], 7100)).toBeFalse();
	for (const bad of [
		{ source: 'virtual' as const }, { bh1750_ok: false }, { bme280_ok: false },
		{ lux: null }, { temp_c: null }, { hum_pct: null }, { press_hpa: null },
	]) {
		expect(streaming([{ ...sample, ...bad }, second], 3000)).toBeFalse();
		expect(streaming([sample, { ...second, ...bad }], 3000)).toBeFalse();
	}
});
