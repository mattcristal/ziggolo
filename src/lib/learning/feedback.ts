import type { ZiggoloEngine } from '../sim/engine.svelte';
import * as copy from './feedbackText';

const readings = { lux: 'lux', tempC: 'temp_c', humPct: 'hum_pct', pressHpa: 'press_hpa' } as const;
const fields = Object.keys(readings) as (keyof typeof readings)[];

function snapshot(e: ZiggoloEngine) {
	const c = e.parsedConfig;
	return {
		status: e.firmwareStatus, config: c, sample: e.latest, env: { ...e.env },
		light: e.cable1Connected, weather: e.cable2Connected,
		matches: { light: e.bh1750Address === c.bh1750Addr, weather: e.bme280Address === c.bme280Addr }
	};
}
type Frame = ReturnType<typeof snapshot>;

// Wiring changes immediately. Environment controls may change many times between polls.
export class FeedbackTracker {
	private current: copy.Feedback | null = null;
	private previous?: Frame;
	private measured?: Frame;
	private pending = new Set<copy.Sensor>();
	private seen = new Set<copy.Sensor>();

	// Undefined keeps the current card and its disclosure open. Null clears it.
	update(e: ZiggoloEngine): copy.Feedback | null | undefined {
		const next = this.detect(e);
		if (next === undefined) return;
		if (next && this.current?.title === next.title && this.current.text === next.text) return;
		this.current = next;
		return next;
	}

	private detect(e: ZiggoloEngine): copy.Feedback | null | undefined {
		if (e.sourceMode !== 'virtual') {
			this.previous = this.measured = undefined;
			this.pending.clear();
			this.seen.clear();
			return null;
		}
		const now = snapshot(e);
		const prev = this.previous;
		const last = this.measured;
		this.previous = now;
		const { status, config, sample, env } = now;
		const fresh = sample?.source === 'virtual' && sample !== last?.sample;
		if (!last || fresh || !sample) this.measured = now;
		if (status !== 'running') {
			this.pending.clear();
			return prev?.status !== status || fields.some(k => prev.env[k] !== env[k]) ? copy.stopped[status] : undefined;
		}
		if (config.mode === 'scan') {
			this.pending.clear();
			return prev?.config !== config || prev.status !== status || prev.light !== now.light ||
				prev.weather !== now.weather || fields.some(k => prev.env[k] !== env[k]) ? copy.scan : undefined;
		}
		const valid = {
			light: now.light && now.matches.light && sample?.bh1750_ok && sample.lux !== null,
			weather: now.light && now.weather && now.matches.weather && sample?.bme280_ok && sample.temp_c !== null
		};
		let reply: copy.Feedback | undefined;
		for (const sensor of ['light', 'weather'] as const) {
			if (!now[sensor] || !now.light || !now.matches[sensor]) {
				this.pending.delete(sensor);
				continue;
			}
			if (prev && (!prev[sensor] || !prev.matches[sensor])) this.pending.add(sensor);
			if (fresh && valid[sensor]) {
				if (this.pending.delete(sensor)) reply ??= copy.connected(sensor, this.seen.has(sensor));
				this.seen.add(sensor);
			}
		}
		if (!prev || !last) return null;
		if (prev.status === 'unpowered') return copy.running;
		const started = prev.status !== status || config !== prev.config;
		if (prev.light && !now.light) return copy.disconnected('light', now.weather);
		if (prev.weather && !now.weather) return copy.disconnected('weather', false);
		for (const sensor of ['light', 'weather'] as const) {
			if (now.light && now[sensor] && !now.matches[sensor] &&
				(started || prev.matches[sensor] || !prev[sensor] || !prev.light)) return copy.mismatch(sensor);
		}
		if (reply) return reply;
		if (started) return copy.program(config);
		if (this.pending.size) return copy.waiting;
		if (env.dynamicWave !== prev.env.dynamicWave) return env.dynamicWave ? copy.wave : null;
		if (env.noiseEnabled !== prev.env.noiseEnabled) return env.noiseEnabled ? copy.noise : null;
		if (!fresh || !last.sample) return;
		const moved = fields.filter(k => last.env[k] !== env[k]);
		if (!moved.length) return;
		if (env.dynamicWave) return copy.wave;
		const field = moved[0];
		const sensor = field === 'lux' ? 'light' : 'weather';
		if (!now.light) return copy.disconnected('light', now.weather);
		if (!now[sensor]) return copy.disconnected(sensor, false);
		if (!now.matches[sensor]) return copy.mismatch(sensor);
		if (!valid[sensor]) return null;

		// Only explain a rule when the measured value and actual LED agree.
		// Near noisy boundaries use one stable hint on either side.
		if (config.mode !== 'comfort') {
			const { lux, temp_c: temp, neopixel: led } = sample;
			const { luxDarkThreshold: limit, tempWarnC: hot } = config;
			if (env.noiseEnabled && temp !== null && (moved.includes('tempC') || moved.includes('lux')) && Math.abs(temp - hot) < 0.15) return copy.near;
			if (led === '#ff4444' && temp !== null && temp >= hot &&
				(last.sample.neopixel !== led || moved.includes('lux'))) return copy.heatRule(hot);
			if (lux !== null && (moved.includes('lux') || (moved.includes('tempC') && last.sample.neopixel === '#ff4444'))) {
				if (env.noiseEnabled && Math.abs(lux - limit) < Math.max(2, limit * 0.01)) return copy.near;
				if (last.sample.neopixel !== led && led === (lux < limit ? '#6c63ff' : '#10d694'))
					return copy.lightRule(limit, lux < limit);
			}
		}
		const before = last.sample[readings[field]];
		const after = sample[readings[field]];
		if (before === null || after === null || (after - before) * (env[field] - last.env[field]) <= 0) return null;
		return copy.changed(field, after > before);
	}
}
