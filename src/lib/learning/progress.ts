import { inspectFirmware } from '../sim/firmwareParser';
import type { Outcome } from './labs';
import { smartLight } from './microcontroller';
import { journey, allLessons, allProjects, discoveries } from './journey';
import { intervals, roomLimits, warningLimits } from './activities';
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
	updated?: number;
	circuit?: Checkpoint;
}
export interface Progress {
	version: 2;
	coding: number[];
	active: string;
	entries: Record<string, Entry>;
}

function valid(c: Checkpoint, lesson: Lesson, index: number) {
	if (typeof c.code !== 'string' || !c.code.length || c.code.length > 100000) return false;
	const { config } = inspectFirmware(c.code);
	if (!config || config.mode !== 'dashboard' || config.bh1750Addr !== 0x23 || config.bme280Addr !== 0x76) return false;
	if (lesson === smartLight) {
		if (index >= 2 && !roomLimits.includes(config.luxDarkThreshold)) return false;
		if (index >= 3 && !intervals.includes(config.pollIntervalMs)) return false;
	} else if (lesson.id === 'blink-light') {
		if (!intervals.includes(config.pollIntervalMs)) return false;
	} else if (lesson.id === 'weather-station') {
		if (!c.power || !c.light || !c.weather) return false;
	} else if (lesson.project) {
		if (!c.light || (lesson.id !== 'night-light' && !c.weather)) return false;
		if (lesson.id === 'temperature-warning' ? !warningLimits.includes(config.tempWarnC)
			: !roomLimits.includes(config.luxDarkThreshold) || config.tempWarnC !== 28) return false;
	}
	// A saved setup must still be usable by steps without wiring controls.
	if (lesson.setup.power && !c.power || lesson.setup.light && !c.light) return false;
	if (lesson.setup.weather && !c.weather && !lesson.steps.slice(0, index).some(s => s.goal === 'missing')) return false;
	return [c.power, c.light, c.weather].every(x => typeof x === 'boolean') &&
		[c.lux, c.tempC, c.humPct, c.pressHpa].every(Number.isFinite) &&
		c.lux >= 0 && c.lux <= 65535 && c.tempC >= -40 && c.tempC <= 85 &&
		c.humPct >= 0 && c.humPct <= 100 && c.pressHpa >= 300 && c.pressHpa <= 1100;
}

export function restore(raw?: string | null, legacyStep = 0, completed = false): Progress {
	const result: Progress = { version: 2, coding: [], active: lessons[0].id, entries: {} };
	try {
		const data = JSON.parse(raw || 'null');
		if ((data?.version === 1 || data?.version === 2) && data.entries && typeof data.entries === 'object') {
			if (data.version === 2 && Array.isArray(data.coding)) {
				result.coding = [0, 1, 2, 3, 4].filter(i => data.coding.includes(i));
			}
			for (const l of data.version === 1 ? lessons : journey) {
				if (l.id === data.active) result.active = l.id;
				const entry = data.entries[l.id];
				if (!entry || !Number.isInteger(entry.index) || entry.index < 0 || entry.index > l.steps.length) continue;
				if (entry.index && entry.index < l.steps.length && (!entry.circuit || !valid(entry.circuit, l, entry.index))) continue;
				result.entries[l.id] = { index: entry.index, skipped: entry.skipped === true && entry.index < l.steps.length,
					updated: Number.isSafeInteger(entry.updated) && entry.updated > 0 && entry.updated <= Date.now() ? entry.updated : 0,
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
		e.loadLesson(c.code);
		Object.assign(e.env, { lux: c.lux, humPct: c.humPct, pressHpa: c.pressHpa });
	}
	if (setup.power) e.powerOn();
	// Take a fresh baseline before reproducing a saved temperature change.
	if (c && c.tempC !== e.env.tempC) {
		e.env.tempC = c.tempC;
		e.sampleEnvironment();
	}
}

export function advance(entry: Entry, lesson: Lesson, e: ZiggoloEngine, choice?: number, outcome?: Outcome) {
	const step = lesson.steps[entry.index];
	if (!step || !canAdvance(step, e, choice, outcome)) return false;
	const { lux, tempC, humPct, pressHpa } = e.env;
	entry.index++;
	entry.updated = Date.now();
	entry.circuit = entry.index === lesson.steps.length ? undefined : {
		power: e.usbConnected, light: e.cable1Connected, weather: e.cable2Connected,
		lux, tempC, humPct, pressHpa, code: e.flashedCode,
	};
	return true;
}

export function status(p: Progress, lesson: Lesson) {
	const entry = p.entries[lesson.id];
	if (!entry) return 'Not started';
	if (entry.index === lesson.steps.length) return 'Completed';
	return entry.skipped ? 'Skipped' : 'In progress';
}

export function overview(p: Progress) {
	const completed = (l: Lesson) => status(p, l) === 'Completed';
	const available = (l: Lesson) => !completed(l) && !p.entries[l.id]?.skipped;
	const active = journey.find(l => l.id === p.active)!;
	const next = available(active) ? active : journey.slice(journey.indexOf(active) + 1).find(available)
		?? journey.find(available) ?? journey.find(l => !completed(l));
	const started = journey.filter(l => p.entries[l.id]);
	const last = started.filter(l => p.entries[l.id].index > 0)
		.sort((a, b) => (p.entries[b.id].updated || 0) - (p.entries[a.id].updated || 0) ||
			Number(b.id === p.active) - Number(a.id === p.active))[0];
	const activities = started.flatMap(l => l.steps.slice(0, p.entries[l.id].index));
	const goals = new Set(activities.map(s => s.goal));
	const built = allProjects.filter(completed).length;
	const milestones = [
		goals.has('power') && 'First board powered',
		['dark', 'pressure', 'configure', 'lamp', 'warning'].some(goal => activities.some(s => s.goal === goal)) && 'First sensor connected',
		(goals.has('edit') || p.coding.some(i => i !== 3)) && 'First program modified',
		goals.has('repair') && 'First problem solved',
		built && 'First project completed',
	].filter(Boolean);
	return {
		active, next, last, returning: started.length > 0 || p.coding.length > 0, milestones, built,
		lessons: allLessons.filter(completed).length,
		concepts: journey.filter(completed).map(l => discoveries[l.id][0]),
		activities: activities.length,
		challenges: activities.filter(s => s.goal || s.lab).length,
		total: journey.reduce((sum, l) => sum + l.steps.length, 0),
	};
}
