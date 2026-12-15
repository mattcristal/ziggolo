import { afterEach, expect, test } from 'bun:test';
import { ZiggoloEngine } from '../sim/engine.svelte';
import { explain, ledColor, trySettings } from './howItWorks';

let engine: ZiggoloEngine;
function start() {
	engine = new ZiggoloEngine(true);
	Object.assign(engine.env, { noiseEnabled: false, lux: 25 });
	engine.start();
	return engine;
}
afterEach(() => engine.destroy());

test('captures one complete poll and keeps it stable during live updates and isolated trials', () => {
	const e = start();
	const cycle = e.latestCycle!;
	expect(cycle.result.sample).toEqual(e.latest);
	expect(cycle.result.transactions).toEqual([...e.i2cLog].reverse().map(({ id, bus, ...tx }) => tx));
	const recording = JSON.stringify(cycle);
	const count = e.history.length;
	const steps = explain(cycle, 'light');
	expect(steps.map(s => s.title)).toContain('Is 25 less than 80 lux?');
	expect(steps.filter(s => s.transfer).map(s => s.transfer?.direction)).toEqual(['request', 'reply']);
	expect(steps.at(-1)?.title).toBe('Purple LED');
	const equal = trySettings(cycle, 25, 25);
	expect(explain(equal, 'light').at(-2)?.title).toStartWith('No');
	expect(ledColor(equal).name).toBe('Green');
	expect(e.parsedConfig.luxDarkThreshold).toBe(80);
	expect(e.history.length).toBe(count);
	expect(e.latestCycle).toBe(cycle);
	e.env.lux = 500;
	e.sampleEnvironment();
	expect(e.latest?.neopixel).toBe(ledColor(trySettings(cycle, 500, 80)).hex);
	expect(JSON.stringify(cycle)).toBe(recording);
});

test('uses decoded readings for weather and threshold decisions, including saturation', () => {
	const e = start();
	e.env.lux = 65535;
	e.parsedConfig.luxDarkThreshold = 60000;
	e.sampleEnvironment();
	const cycle = e.latestCycle!;
	const s = e.latest!;
	expect(s.lux).toBeLessThan(e.env.lux);
	const steps = explain(cycle, 'bus');
	const text = JSON.stringify(steps);
	expect(text).toContain('Is ' + s.lux + ' less than 60000 lux?');
	expect(text).toContain(s.temp_c + ' °C, ' + s.hum_pct + '% humidity and ' + s.press_hpa + ' hPa');
	expect(steps.filter(s => s.transfer).map(s => s.transfer?.sensor)).toEqual(['light','light','weather','weather']);
	expect(ledColor(cycle).hex).toBe(s.neopixel!);
});

test('cable loss and mismatched addresses never animate a missing reply', () => {
	const e = start();
	e.toggleCable2();
	expect(e.latestCycle).toBeNull();
	e.sampleEnvironment();
	const weather = explain(e.latestCycle!, 'weather');
	expect(weather.some(s => s.transfer)).toBeFalse();
	expect(weather.filter(s => s.missing).map(s => s.missing)).toEqual(['weather']);
	expect(JSON.stringify(explain(e.latestCycle!, 'weather'))).toContain('Cable 2');
	e.toggleBH1750Address();
	e.sampleEnvironment();
	const failed = explain(e.latestCycle!, 'bus');
	expect(JSON.stringify(failed)).toContain('0x5C');
	expect(failed.filter(s => s.missing).map(s => s.missing)).toEqual(['light', 'weather']);
	expect(failed.some(s => s.transfer)).toBeFalse();
	expect(e.latestCycle!.result.decision.rule).toBe('missing');
	e.parsedConfig.bh1750Addr = 0x5c;
	e.sampleEnvironment();
	expect(ledColor(e.latestCycle!).name).toBe('Purple');
	e.toggleCable1();
	e.sampleEnvironment();
	expect(explain(e.latestCycle!, 'bus').some(s => s.transfer)).toBeFalse();
	expect(explain(e.latestCycle!, 'light').at(-1)?.title).toBe('Pink LED');
});

test('temperature takes priority except in the guided light experiment', () => {
	const e = start();
	e.env.tempC = 35;
	e.sampleEnvironment();
	expect(e.latestCycle!.result.decision.rule).toBe('heat');
	expect(JSON.stringify(explain(e.latestCycle!, 'light'))).not.toContain('less than');
	e.beginLightExperiment();
	expect(e.latestCycle!.lightOnly).toBeTrue();
	expect(ledColor(e.latestCycle!).hex).toBe(e.lightExperimentReading!.ledHex);
	expect(e.latestCycle!.result.decision.rule).toBe('dark');
	e.endLightExperiment();
	expect(ledColor(e.latestCycle!).name).toBe('Red');
});

test('raw, comfort and scan modes report only their actual rules and output', () => {
	const e = start();
	for (const mode of ['raw', 'comfort', 'scan'] as const) {
		e.parsedConfig.mode = mode;
		e.sampleEnvironment();
		const cycle = e.latestCycle!;
		const text = JSON.stringify(explain(cycle, 'bus'));
		expect(text.includes('less than')).toBe(mode === 'raw');
		expect(cycle.result.decision.rule).toBe(mode === 'raw' ? 'dark' : mode);
		if (mode === 'scan') {
			expect(cycle.result.sample).toBeNull();
			expect(text).toContain('Devices found · 2');
			expect(text).not.toContain('lux');
		} else expect(ledColor(cycle).hex).toBe(e.latest!.neopixel!);
	}
	e.toggleRunPause();
	expect(e.latestCycle).toBeNull();
	e.powerOff();
	expect(e.latestCycle).toBeNull();
});
