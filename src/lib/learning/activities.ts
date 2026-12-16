import type { ZiggoloEngine } from '../sim/engine.svelte';
import { FIRMWARE_EXAMPLES } from '../sim/presets';

export const roomLimits = [150, 400];
export const channels = [
	['lux', 'Brightness', 0, 1000, 'lux'],
	['tempC', 'Temperature', 10, 40, '°C'],
	['humPct', 'Relative humidity', 10, 100, '%'],
	['pressHpa', 'Air pressure', 950, 1050, 'hPa'],
] as const;

export function programWithLimit(limit: number) {
	return FIRMWARE_EXAMPLES[0].code.replace(/(LUX_DARK_THRESHOLD: f32 = )[0-9.]+/,
		(_, prefix) => prefix + limit.toFixed(1));
}

export function configureRoom(engine: ZiggoloEngine, limit: number) {
	engine.code = programWithLimit(limit);
	engine.flashAndRun();
}

export const warningLimits = [26, 32];

export function configureWarning(engine: ZiggoloEngine, limit: number) {
	engine.code = FIRMWARE_EXAMPLES[0].code.replace(/(TEMP_WARN_C: f32 = )[0-9.]+/,
		(_, prefix) => prefix + limit.toFixed(1));
	engine.flashAndRun();
}

export const intervals = [400, 1600];

export function setIntervalMs(engine: ZiggoloEngine, ms: number) {
	engine.clearHistory();
	engine.loadLesson(engine.flashedCode.replace(/POLL_INTERVAL_MS: u32 = \d+/, 'POLL_INTERVAL_MS: u32 = ' + ms));
}

export function measuredGap(e: ZiggoloEngine) {
	const [first, second] = e.history.slice(-2);
	return first && second ? second.timestamp - first.timestamp : null;
}

export function observedInterval(e: ZiggoloEngine, target: number) {
	return e.history.some((sample, i, readings) => {
		if (!i) return false;
		const elapsed = sample.timestamp - readings[i - 1].timestamp;
		return Math.abs(elapsed - target) <= Math.max(50, target * 0.1);
	});
}
