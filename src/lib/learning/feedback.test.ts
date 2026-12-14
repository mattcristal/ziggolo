import { afterEach, beforeEach, expect, test } from 'bun:test';
import { ZiggoloEngine } from '../sim/engine.svelte';
import { FeedbackTracker } from './feedback';
import { programWithLimit } from './activities';
import { FIRMWARE_EXAMPLES } from '../sim/presets';

let e: ZiggoloEngine;
let tracker: FeedbackTracker;
const observe = () => tracker.update(e);
function measure() {
	e.sampleEnvironment();
	return observe();
}

beforeEach(() => {
	e = new ZiggoloEngine(true);
	e.env.noiseEnabled = false;
	e.start();
	tracker = new FeedbackTracker();
	expect(observe()).toBeNull();
});
afterEach(() => e.destroy());

test('power and pause feedback follows the running state', () => {
	e.powerOff();
	expect(observe()?.kind).toBe('warning');
	e.powerOn();
	expect(observe()?.title).toContain('running');
	e.toggleRunPause();
	expect(observe()?.title).toContain('paused');
	e.env.lux = 10;
	expect(measure()).toBeUndefined();
});

test('waits for measurements, then explains the direction and configured LED decision', () => {
	e.code = programWithLimit(250);
	e.pressReset();
	expect(observe()?.text).toContain('250 lux');
	e.env.lux = 400;
	expect(observe()).toBeUndefined();
	expect(measure()?.title).toBe('Light fell');
	e.env.lux = 375;
	expect(measure()).toBeUndefined();
	e.env.lux = 150;
	expect(measure()?.text).toContain('purple');
	e.env.lux = 250;
	expect(measure()?.text).toContain('at least 250 lux');
	e.env.tempC = 26;
	expect(measure()?.title).toBe('Temperature rose');
	e.env.tempC = 33;
	expect(measure()?.text).toContain('red');
	e.env.lux = 20;
	expect(measure()).toBeUndefined();
	e.env.tempC = 22;
	expect(measure()?.text).toContain('purple');
});

test('automatic polling is silent even as noisy readings move across a limit', () => {
	e.env.noiseEnabled = true;
	observe();
	e.env.lux = 80;
	expect(measure()?.kind).toBe('hint');
	for (let i = 0; i < 50; i++) {
		e.env.lux = i % 2 ? 80.1 : 79.9;
		expect(measure()).toBeUndefined();
	}
	e.env.dynamicWave = true;
	expect(observe()?.title).toContain('automatically');
	for (let i = 0; i < 30; i++) expect(measure()).toBeUndefined();
});

test('cable state alone never confirms recovery, even when a previous reading remains', () => {
	e.toggleCable1();
	expect(observe()?.text).toContain('Both sensors');
	e.toggleCable1();
	expect(observe()?.kind).toBe('hint');
	expect(measure()?.kind).toBe('success');
	e.toggleCable2();
	expect(observe()?.text).toContain('weather');
	measure();
	e.toggleBME280Address();
	e.toggleCable2();
	expect(observe()?.title).toContain('address');
	expect(measure()).toBeUndefined();
	e.toggleBME280Address();
	expect(observe()?.kind).toBe('hint');
	expect(measure()?.kind).toBe('success');
	expect(measure()).toBeUndefined();
});

test('first reply is a discovery and missing sensors cannot explain changes', () => {
	e.toggleCable1();
	e.sampleEnvironment();
	tracker = new FeedbackTracker();
	observe();
	e.env.lux = 50;
	expect(measure()?.kind).toBe('problem');
	e.toggleCable1();
	expect(measure()?.kind).toBe('discovery');
	e.env.humPct = 70;
	expect(measure()?.title).toBe('Relative humidity rose');
	e.env.pressHpa = 990;
	expect(measure()?.title).toBe('Air pressure fell');
});

test('comfort and scanner programs never inherit dashboard explanations', () => {
	for (const mode of ['comfort','scan']) {
		e.code = FIRMWARE_EXAMPLES.find(p => p.mode === mode)!.code;
		e.pressReset();
		expect(observe()?.title).toBe(mode === 'scan' ? 'Looking for sensors' : 'Comfort program running');
		e.env.lux = mode === 'comfort' ? 5 : 600;
		const message = measure();
		if (mode === 'comfort') expect(message?.title).toBe('Light fell');
		else expect(message).toBeUndefined();
		expect(message?.text ?? '').not.toContain('purple');
	}
});

test('physical sessions clear the baseline without interpreting real data', () => {
	e.sourceMode = 'serial';
	expect(observe()).toBeNull();
	e.sourceMode = 'virtual';
	expect(observe()).toBeNull();
	expect(measure()).toBeUndefined();
});
