import type { ZiggoloEngine } from '../sim/engine.svelte';
import { intervals, observedInterval, roomLimits } from './activities';
import { explain } from './howItWorks';
import type { Counter } from './memory';
import { initialMqtt } from './mqtt';

export type Lab = 'blink' | 'pause' | 'processor' | 'signal' | 'memory' | 'interval' | 'equal' | 'below'
	| 'cores' | 'helpers' | 'store' | 'limit' | 'nightfall' | 'mqtt';

export function initialLab() {
	return {
		index: 0, counter: { phase: 'ready', count: null } as Counter,
		brightness: null as number | null, readings: 0, frames: 0,
		transferred: 0, sent: 0, checked: false,
		mqtt: initialMqtt(),
	};
}
export type Outcome = ReturnType<typeof initialLab>;

export function runTurn(state: Outcome, paused: boolean) {
	if (!paused) state.readings++;
	state.frames++;
}

export const colors = ['Orange', 'Green', 'Purple'];
export function transfer(state: Outcome) {
	// PIO consumes the previous color while DMA supplies the next one.
	if (state.sent < state.transferred) state.sent++;
	if (state.transferred < colors.length) state.transferred++;
	else state.checked = true;
}

export function verified(lab: Lab, e: ZiggoloEngine, state: Outcome) {
	const { counter, readings, frames, sent, transferred, checked } = state;
	if (lab === 'memory') return counter.phase === 'restarted' && counter.before > 0;
	if (lab === 'cores') return readings > 0 && frames > readings;
	if (lab === 'helpers') return checked && sent === colors.length && transferred === sent;
	if (!e.usbConnected || e.latest?.source !== 'virtual') return false;
	if (lab === 'mqtt') return state.mqtt.compared;
	if (lab === 'pause') return !e.running && e.firmwareStatus === 'paused' && e.history.some(s => s.led !== e.latest?.led);
	const cycle = e.latestCycle;
	if (lab === 'blink') return !!cycle && intervals.includes(cycle.config.pollIntervalMs) &&
		observedInterval(e, cycle.config.pollIntervalMs) && e.history.some(s => s.led !== e.latest?.led);
	const { lux, neopixel } = e.latest;
	if (!cycle || !e.running || e.hasUnflashedChanges || !e.latest.bh1750_ok || lux === null ||
		!cycle.result.transactions.some(t => t.address === 0x23 && t.ack && t.rxBytes.length === 2)) return false;
	const { luxDarkThreshold: limit, pollIntervalMs: ms } = cycle.config;
	const green = neopixel === '#10d694';
	const purple = neopixel === '#6c63ff';
	switch (lab) {
		case 'processor':
		case 'signal': return green && state.index === explain(cycle, lab === 'processor' ? lab : 'light').length - 1;
		case 'equal': return green && lux === limit && e.env.lux === limit;
		case 'below': return purple && lux < limit && e.env.lux < limit;
		case 'store': return state.brightness === lux;
		case 'limit': return roomLimits.includes(limit) && green && lux >= limit;
		case 'interval': return intervals.includes(ms) && observedInterval(e, ms);
		case 'nightfall': return intervals.includes(ms) && roomLimits.includes(limit) && purple && lux < limit && cycle.result.sampled.lux === e.env.lux;
	}
}
