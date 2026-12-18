import { hexToRgb } from './metrics';
import type { TelemetrySample } from './types';

export function parseObject(text: string): Record<string, unknown> | null {
	if (!text.startsWith('{') || !text.endsWith('}')) return null;
	try {
		const value = JSON.parse(text);
		return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
	} catch {
		return null;
	}
}

// A board may also emit diagnostic JSON that should only appear in the console.
export function boardSample(parsed: Record<string, unknown>, connectedAt: number, now: number): TelemetrySample | null {
	if (!['lux', 'temp_c', 'hum_pct', 'press_hpa', 'led', 'neopixel', 'bh1750_ok', 'bme280_ok']
		.some((key) => Object.hasOwn(parsed, key))) return null;

	const rawLux =
		typeof parsed.lux === 'number' && Number.isFinite(parsed.lux) && parsed.lux >= 0
			? parsed.lux
			: null;
	const rawTemp =
		typeof parsed.temp_c === 'number' && Number.isFinite(parsed.temp_c)
			? parsed.temp_c
			: null;
	const rawHum =
		typeof parsed.hum_pct === 'number' && Number.isFinite(parsed.hum_pct) && parsed.hum_pct >= 0 && parsed.hum_pct <= 100
			? parsed.hum_pct
			: null;
	const rawPress =
		typeof parsed.press_hpa === 'number' &&
		Number.isFinite(parsed.press_hpa) &&
		parsed.press_hpa > 0
			? parsed.press_hpa
			: null;

	const bhOk = typeof parsed.bh1750_ok === 'boolean' ? parsed.bh1750_ok : rawLux !== null;
	const bmeOk = typeof parsed.bme280_ok === 'boolean' ? parsed.bme280_ok
		: rawTemp !== null || rawHum !== null || rawPress !== null;

	const neoHex = typeof parsed.neopixel === 'string' && hexToRgb(parsed.neopixel)
		? parsed.neopixel
		: null;

	const sample: TelemetrySample = {
		t_ms: typeof parsed.t_ms === 'number' ? parsed.t_ms : now - connectedAt,
		timestamp: now,
		temp_c: bmeOk ? rawTemp : null,
		hum_pct: bmeOk ? rawHum : null,
		press_hpa: bmeOk ? rawPress : null,
		lux: bhOk ? rawLux : null,
		led: typeof parsed.led === 'boolean' ? parsed.led : null,
		neopixel: neoHex,
		source: 'serial',
		bh1750_ok: bhOk,
		bme280_ok: bmeOk,
	};
	if (parsed.program === 'blink' && sample.led !== null) {
		sample.program = 'blink';
	}
	return sample;
}

export function telemetryCSV(history: readonly TelemetrySample[]): string {
	const header = 'timestamp_iso,t_ms,source,temp_c,hum_pct,press_hpa,lux,led,neopixel\n';
	const rows = history.map((s) =>
		[
			new Date(s.timestamp).toISOString(),
			s.t_ms,
			s.source,
			s.temp_c ?? '',
			s.hum_pct ?? '',
			s.press_hpa ?? '',
			s.lux ?? '',
			s.led,
			s.neopixel,
		].join(',')
	);
	return header + rows.join('\n');
}
