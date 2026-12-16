import { afterEach, expect, test } from 'bun:test';
import { ZiggoloEngine } from '../sim/engine.svelte';
import { FIRMWARE_EXAMPLES } from '../sim/presets';
import { followCode, nextPass } from './followCode';

const [dashboard, scan, comfort, raw] = FIRMWARE_EXAMPLES;
let engine: ZiggoloEngine;
function start(source = dashboard.code) {
	engine = new ZiggoloEngine(true);
	Object.assign(engine.env, { noiseEnabled: false, lux: 25 });
	engine.start();
	engine.loadLesson(source);
	return engine.latestCycle!;
}
afterEach(() => engine.destroy());

function replay() {
	const result = followCode(engine.flashedCode, engine.latestCycle);
	if (typeof result === 'string') throw new Error(result);
	return result.steps;
}

test('maps the comparison past comments and shows only values available in each step', () => {
	const source = '// else if (lux_opt\n\n' + dashboard.code.replace('80.0;', '91.5;');
	const cycle = start(source);
	const steps = replay();
	const check = steps.find(s => s.focus.includes('Dark check'))!;
	expect(check.part).toBe('core0');
	expect(source.slice(check.range.from, check.range.to)).toStartWith('else if (lux_opt');
	expect(source.split('\n')[check.range.line - 1]).toContain('LUX_DARK_THRESHOLD');
	expect(check.explanation).toContain('25 is smaller than 91.5');
	expect(check.explanation).toContain('purple');
	expect(check.values.filter(v => v.changed).map(v => v.name)).toEqual(['Dark check']);
	expect(check.values.find(v => v.name === 'humidity')?.value).toBe(cycle.result.sample!.hum_pct + ' %');
	expect(steps[0].values.every(v => v.kind === 'Constant')).toBe(true);
	expect(steps.at(-1)?.led).toBe(cycle.result.sample!.neopixel!);
});

test('equality is bright and a hot room skips the light comparison', () => {
	start(dashboard.code.replace('80.0;', '25.0;'));
	expect(replay().find(s => s.focus.includes('Dark check'))?.explanation).toContain('chooses green');
	engine.env.tempC = 35;
	engine.sampleEnvironment();
	expect(replay().some(s => s.focus.includes('Dark check'))).toBe(false);
	expect(replay().find(s => s.focus.includes('Heat check'))?.explanation).toContain('chooses red');
});

test('missing sensors show the simulator warning without a fictional Zig branch', () => {
	start();
	engine.toggleCable1();
	engine.sampleEnvironment();
	expect(replay().filter(s => s.part === 'core0').map(s => s.title)).toEqual([
		'Enter the main function', 'Start a pass through the loop'
	]);
	expect(replay().some(s => s.focus.includes('Heat check') || s.focus.includes('Dark check'))).toBeFalse();
	expect(replay().at(-2)?.explanation).toContain('pink');
	expect(replay().find(s => s.focus.includes('lux'))?.reply).toBe(false);
});

test('unrelated drafts, invalid instructions, trials and inconsistent settings cannot replay', () => {
	const cycle = start();
	for (const source of [scan.code, comfort.code, dashboard.code + '\n// draft', dashboard.code + '\ncustom();']) {
		expect(typeof followCode(source, cycle)).toBe('string');
	}
	expect(typeof followCode(dashboard.code, null)).toBe('string');
	expect(typeof followCode(dashboard.code, { ...cycle, lightOnly: true })).toBe('string');
	expect(typeof followCode(dashboard.code, { ...cycle, flashedCode: undefined })).toBe('string');
	expect(typeof followCode(dashboard.code, { ...cycle, config: { ...cycle.config, tempWarnC: 42 } })).toBe('string');
});

test('scanner and raw inspector show replies without attributing a light comparison to either', () => {
	start(scan.code);
	expect(replay().at(-2)?.values.find(v => v.name === 'found')?.value).toBe('2');
	engine.loadLesson(raw.code);
	const steps = replay();
	expect(steps.flatMap(s => s.focus)).toEqual(['POLL_INTERVAL_MS', 'LED state', 'bme_raw', 'bh_raw', 'POLL_INTERVAL_MS']);
	expect(steps.at(-2)?.values.at(-1)?.value).toContain('1E');
});

test('trace links each sensor instruction to its exact payload and compares subsequent passes in isolation', () => {
	const cycle = start();
	const original = followCode(engine.flashedCode, cycle);
	if (typeof original === 'string') throw Error(original);
	const light = original.steps.find(step => step.focus.includes('lux'))!;
	expect(light.messages?.[0].rxBytes).toEqual([0, 30]);
	expect(light.values.find(v => v.name === 'lux')?.number).toEqual({ type: 'f32', value: 25 });
	expect(original.steps.find(s => s.focus.includes('humidity'))?.messages?.[0].txBytes).toEqual([0xf7]);
	const hot = nextPass(original, { tempC: 35 }, 'same');
	if (typeof hot === 'string') throw Error(hot);
	expect(hot.steps[hot.loopStart].title).toContain('loop');
	expect(hot.steps.some(s => s.focus.includes('Dark check'))).toBeFalse();
	expect(hot.steps.at(-1)?.led).toBe('#ff4444');
	expect(hot.cycle.result.redLedOn).toBe(!cycle.result.redLedOn);
	const unplugged = nextPass(hot, {}, 'none');
	if (typeof unplugged === 'string') throw Error(unplugged);
	expect(unplugged.steps.at(-1)?.led).toBe('#f43f5e');
	expect(unplugged.steps.find(s => s.focus.includes('lux'))?.messages?.[0].ack).toBeFalse();
	expect(unplugged.steps.at(-1)?.values.find(v => v.name === 'lux')?.number).toBeUndefined();
	expect(engine.latestCycle).toBe(cycle);
	expect(original.steps.at(-1)?.led).toBe('#6c63ff');
	expect(original.cycle.wiring.cable1Connected).toBeTrue();
});
