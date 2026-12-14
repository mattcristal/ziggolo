import { describe, expect, test } from 'bun:test';
import type { TelemetrySample } from '$lib/sim/types';
import { getSensorConnectionReading } from './sensorConnectionReading';

const sample: TelemetrySample = {
	t_ms: 800,
	timestamp: 800,
	lux: 637.5,
	temp_c: 23.4,
	hum_pct: 46,
	press_hpa: 1015.2,
	bh1750_ok: true,
	bme280_ok: true,
	source: 'virtual',
	led: false,
	neopixel: '#10d694',
};
const receiving = { powered: true, sampling: true, latest: sample, beforeSampling: null };

describe('sensor connection readings', () => {
	test('reports actual measurements, including a light reading of zero', () => {
		expect(getSensorConnectionReading('bh1750', receiving)).toEqual({
			status: 'live',
			values: [637.5],
		});
		expect(getSensorConnectionReading('bh1750', { ...receiving, latest: { ...sample, lux: 0 } })).toEqual({
			status: 'live',
			values: [0],
		});
		expect(getSensorConnectionReading('bme280', receiving)).toEqual({
			status: 'live',
			values: [23.4, 46, 1015.2],
		});
	});

	test('waits for new simulator telemetry after a connection', () => {
		for (const snapshot of [
			{ ...receiving, latest: null },
			{ ...receiving, beforeSampling: sample },
			{ ...receiving, latest: { ...sample, source: 'serial' as const } },
		]) {
			expect(getSensorConnectionReading('bh1750', snapshot)).toEqual({ status: 'loading', values: null });
		}
	});

	test('hides old measurements when unplugged or when the firmware stops sampling', () => {
		expect(getSensorConnectionReading('bh1750', { ...receiving, powered: false })).toEqual({
			status: 'disconnected',
			values: null,
		});
		expect(getSensorConnectionReading('bme280', { ...receiving, sampling: false })).toEqual({
			status: 'unavailable',
			values: null,
		});
	});

	test('distinguishes a failed poll from a partial response', () => {
		expect(getSensorConnectionReading('bme280', {
			...receiving,
			latest: { ...sample, bme280_ok: false },
		})).toEqual({ status: 'unavailable', values: null });
		expect(getSensorConnectionReading('bme280', {
			...receiving,
			latest: { ...sample, temp_c: null, hum_pct: 0, press_hpa: NaN },
		})).toEqual({ status: 'live', values: [null, 0, null] });
	});
});
