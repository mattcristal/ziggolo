import type { TelemetrySample } from '$lib/sim/types';
import type { SensorPopupId } from '$lib/stores/onboarding.svelte';

export type SensorConnectionReading =
	| { status: 'disconnected' | 'unavailable' | 'loading'; values: null }
	| { status: 'live'; values: (number | null)[] };

interface SensorConnectionSnapshot {
	powered: boolean;
	sampling: boolean;
	latest: TelemetrySample | null;
	beforeSampling: TelemetrySample | null;
}

export function getSensorConnectionReading(
	sensor: SensorPopupId,
	{ powered, sampling, latest, beforeSampling }: SensorConnectionSnapshot,
): SensorConnectionReading {
	if (!powered) return { status: 'disconnected', values: null };
	if (!sampling) return { status: 'unavailable', values: null };
	if (!latest || latest === beforeSampling || latest.source !== 'virtual') {
		return { status: 'loading', values: null };
	}

	const isLight = sensor === 'bh1750';
	const responded = isLight ? latest.bh1750_ok : latest.bme280_ok;
	const readings = isLight ? [latest.lux] : [latest.temp_c, latest.hum_pct, latest.press_hpa];
	const values = readings.map((reading) => Number.isFinite(reading) ? reading : null);
	if (!responded || values.every((value) => value === null)) {
		return { status: 'unavailable', values: null };
	}
	return { status: 'live', values };
}
