import { parseFirmwareSource } from '../sim/firmwareParser';
import { lessons } from './lessons';
import type { Lesson, Setup } from './types';
import type { ZiggoloEngine } from '../sim/engine.svelte';
import { canAdvance } from './evaluation';

export const key = 'ziggolo:learning';
interface Checkpoint extends Setup {
	lux: number;
	tempC: number;
	humPct: number;
	pressHpa: number;
	code: string;
}
interface Entry {
	index: number;
	skipped?: boolean;
	circuit?: Checkpoint;
}
export interface Progress {
	version: 1;
	active: string;
	entries: Record<string, Entry>;
}

function valid(c: Checkpoint, lesson: Lesson, index: number) {
	if (typeof c.code !== 'string' || !c.code.length || c.code.length > 100000) return false;
	const config = parseFirmwareSource(c.code);
	if (config.mode !== 'dashboard' || config.bh1750Addr !== 0x23 || config.bme280Addr !== 0x76) return false;
	// A saved setup must still be usable by steps without wiring controls.
	if (lesson.setup.power && !c.power || lesson.setup.light && !c.light) return false;
	if (lesson.setup.weather && !c.weather && !lesson.steps.slice(0, index).some(s => s.goal === 'missing')) return false;
	return [c.power, c.light, c.weather].every(x => typeof x === 'boolean') &&
		[c.lux, c.tempC, c.humPct, c.pressHpa].every(Number.isFinite) &&
		c.lux >= 0 && c.lux <= 65535 && c.tempC >= -40 && c.tempC <= 85 &&
		c.humPct >= 0 && c.humPct <= 100 && c.pressHpa >= 300 && c.pressHpa <= 1100;
}

export function restore(raw?: string | null, legacyStep = 0, completed = false): Progress {
	const result: Progress = { version: 1, active: lessons[0].id, entries: {} };
	try {
		const data = JSON.parse(raw || 'null');
		if (data?.version === 1 && data.entries && typeof data.entries === 'object') {
			for (const l of lessons) {
				if (l.id === data.active) result.active = l.id;
				const entry = data.entries[l.id];
				if (!entry || !Number.isInteger(entry.index) || entry.index < 0 || entry.index > l.steps.length) continue;
				if (entry.index && entry.index < l.steps.length && (!entry.circuit || !valid(entry.circuit, l, entry.index))) continue;
				result.entries[l.id] = { index: entry.index, skipped: entry.skipped === true && entry.index < l.steps.length,
					circuit: entry.index && entry.index < l.steps.length ? entry.circuit : undefined };
			}
			return result;
		}
	} catch { /* Fall back to the original guided setup. */ }
	if (completed || legacyStep >= 1) result.entries.board = { index: lessons[0].steps.length };
	if (completed || legacyStep >= 3) result.entries.light = { index: lessons[1].steps.length };
	if (completed || legacyStep) result.active = result.entries.light ? 'weather' : 'light';
	return result;
}

export function select(progress: Progress, lesson: Lesson, restart = false) {
	progress.active = lesson.id;
	if (restart || !progress.entries[lesson.id]) progress.entries[lesson.id] = { index: 0 };
	progress.entries[lesson.id].skipped = false;
}

export function prepare(e: ZiggoloEngine, lesson: Lesson, entry?: Entry) {
	e.enterGuidedInitialState();
	e.env.noiseEnabled = false;
	const c = entry?.circuit;
	const setup = c ?? lesson.setup;
	e.cable1Connected = setup.light;
	e.cable2Connected = setup.weather;
	if (c) {
		e.code = c.code;
		Object.assign(e.env, { lux: c.lux, humPct: c.humPct, pressHpa: c.pressHpa });
	}
	if (setup.power) e.powerOn();
	// Take a fresh baseline before reproducing a saved temperature change.
	if (c && c.tempC !== e.env.tempC) {
		e.env.tempC = c.tempC;
		e.sampleEnvironment();
	}
}

export function advance(entry: Entry, lesson: Lesson, e: ZiggoloEngine, choice?: number) {
	const step = lesson.steps[entry.index];
	if (!step || !canAdvance(step, e, choice)) return false;
	const { lux, tempC, humPct, pressHpa } = e.env;
	entry.index++;
	entry.circuit = entry.index === lesson.steps.length ? undefined : {
		power: e.usbConnected, light: e.cable1Connected, weather: e.cable2Connected,
		lux, tempC, humPct, pressHpa, code: e.flashedCode,
	};
	return true;
}
