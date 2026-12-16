import { afterEach, expect, test } from 'bun:test';
import { ZiggoloEngine } from '../sim/engine.svelte';
import { explain, ledColor, processorReplay, trySettings } from './howItWorks';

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

test('processor follows decoded brightness through seven hardware stages, including equality', () => {
	const base = start().latestCycle!;
	for (const [room, threshold, comparison, relation, color] of [
		[25, 80, '25 < 80', 'below', 'Purple'],
		[25, 25, '25 < 25', 'equal to', 'Green'],
		[25, 20, '25 < 20', 'above', 'Green'],
		[65535, 60000, '54612.5 < 60000', 'below', 'Purple']
	] as const) {
		const cycle = trySettings(base, room, threshold);
		const { steps, facts } = processorReplay(cycle);
		expect(steps.map(s => s.part)).toEqual(['i2c', 'i2c', 'sram', 'core0', 'core0', 'gpio', 'timers']);
		expect(steps[4].caption).toContain(relation);
		expect(steps[5].caption).toContain(color.toLowerCase());
		expect(steps[6].caption).toContain(String(base.config.pollIntervalMs));
		expect(facts).toContainEqual({ label: 'Comparison', value: comparison, from: 3 });
		expect(facts).toContainEqual({ label: 'Result', value: color === 'Purple' ? 'True' : 'False', from: 3 });
		expect(facts).toContainEqual({ label: 'LED color', value: color, from: 4 });
		expect(ledColor(cycle).hex).toBe(cycle.result.sample!.neopixel!);
	}
});

test('processor trials respect warning priority and guided light mode without updating the engine', () => {
	const e = start();
	const base = e.latestCycle!;
	const snapshot = JSON.stringify([base, e.env, e.history, e.parsedConfig]);
	const hot = trySettings(base, 25, 80, base.config.tempWarnC);
	const replay = processorReplay(hot);
	expect(replay.facts.find(f => f.label === 'Comparison')?.value).toBe('28 ≥ 28');
	expect(replay.steps[4].caption).toContain('skips the brightness test');
	expect(replay.facts.at(-1)?.value).toBe('Red');
	expect(JSON.stringify([e.latestCycle, e.env, e.history, e.parsedConfig])).toBe(snapshot);
	e.beginLightExperiment();
	const guided = trySettings(e.latestCycle!, 25, 80, 40);
	expect(processorReplay(guided).facts.at(-1)?.value).toBe('Purple');
	expect(explain(guided, 'processor')[3].caption).toContain('ignores temperature');
});

test('processor distinguishes a missing reading from zero and explains wiring faults', () => {
	const e = start();
	const base = e.latestCycle!;
	const trial = (wiring: Partial<typeof base.wiring>) =>
		processorReplay(trySettings(base, 0, 80, 22, { ...base.wiring, ...wiring }));
	const wrong = trial({ bh1750AddrHigh: true });
	expect(wrong.steps[1].caption).toContain('0x5C');
	expect(wrong.facts.some(f => f.label === 'Comparison')).toBeFalse();
	expect(wrong.facts.at(-1)?.value).toBe('Green');
	const unplugged = trial({ cable1Connected: false });
	expect(unplugged.steps[1].caption).toContain('cable 1');
	expect(unplugged.facts.at(-1)?.value).toBe('Pink');
	const zero = trial({ cable2Connected: false });
	expect(zero.steps[1].caption).toContain('cable 2');
	expect(zero.facts.find(f => f.label === 'Comparison')?.value).toBe('0 < 80');
	expect(zero.facts.at(-1)?.value).toBe('Purple');
	expect(e.latestCycle).toBe(base);
});

test('processor follows raw, comfort and scan recordings even when weather is disconnected', () => {
	const e = start();
	for (const mode of ['raw', 'comfort', 'scan'] as const) {
		e.parsedConfig.mode = mode;
		e.sampleEnvironment();
		const cycle = e.latestCycle!;
		const noWeather = trySettings(cycle, 25, 80, 22, { ...cycle.wiring, cable2Connected: false });
		for (const recording of [cycle, noWeather]) {
			const { facts, steps } = processorReplay(recording);
			expect(facts.at(-1)?.value).toBe(ledColor(recording).name);
			expect(facts.some(f => f.label === 'Comparison')).toBe(mode === 'raw');
			if (mode === 'scan') {
				expect(JSON.stringify(steps)).not.toContain('lux');
				expect(facts[0].value).toBe(recording === cycle ? '2' : '1');
			}
			if (mode === 'comfort') expect(steps[3].title).toBe(recording === cycle ? 'Calculate comfort' : 'Check for missing data');
		}
	}
});

test('light replay links a reply to memory, comparison and output without inventing missing values', () => {
	const cycle = start().latestCycle!;
	const steps = explain(cycle, 'light');
	const reply = steps.findIndex(step => step.transfer?.direction === 'reply');
	expect(steps[reply + 1]).toMatchObject({ part: 'sram', title: 'Remember 25 lux' });
	expect(steps[reply + 2].part).toBe('core0');
	expect(steps.at(-1)?.focus).toBe('led');
	const unplugged = trySettings(cycle, 25, 80, 20, { ...cycle.wiring, cable1Connected: false });
	expect(explain(unplugged, 'light').some(step => step.part === 'sram')).toBeFalse();
	expect(ledColor(trySettings(cycle, 250, 150)).name).toBe('Green');
	expect(ledColor(trySettings(cycle, 250, 400)).name).toBe('Purple');
	expect(cycle.config.luxDarkThreshold).toBe(80);
});
