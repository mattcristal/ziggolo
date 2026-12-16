import { expect, test } from 'bun:test';
import { FIRMWARE_EXAMPLES } from '../sim/presets';
import { explainCycle, explainLine, templateGuides } from './editor';
import { ZiggoloEngine } from '../sim/engine.svelte';

test('line help distinguishes instructions, comments and fixed scoring rules', () => {
	expect(explainLine('    while (true) {', 'dashboard')).toContain('repeats');
	expect(explainLine('const rp2xxx = microzig.hal;', 'dashboard')).toContain('hardware abstraction layer');
	expect(explainLine('    _ = microzig.export_startup();', 'dashboard')).toContain('startup code');
	expect(explainLine('}', 'dashboard')).toContain('closing brace');
	expect(explainLine('// TEMP_WARN_C', 'dashboard')).toContain('comment');
	expect(explainLine('if (env.temp_c > TEMP_WARN_C)', 'comfort')).toContain('fixed formula');
});

test('the board explanation uses the recorded result even with an unrun edit', () => {
	const board = new ZiggoloEngine(true);
	try {
		board.env.noiseEnabled = false;
		board.env.lux = 640;
		board.start();
		board.code = board.code.replace('80.0;', '700;');
		expect(explainCycle(board.latestCycle!)).toContain('green');
		board.loadLesson(board.code);
		expect(explainCycle(board.latestCycle!)).toContain('640 lux is below 700 lux');
		board.env.tempC = 35;
		board.sampleEnvironment();
		expect(explainCycle(board.latestCycle!)).toContain('red warning');
	} finally {
		board.destroy();
	}
});

test('each simulator template offers a project and a first experiment', () => {
	for (const example of FIRMWARE_EXAMPLES) {
		const guide = templateGuides[example.mode];
		expect(guide.title).toBeTruthy();
		expect(guide.intro).toBeTruthy();
		expect(guide.tryIt).toBeTruthy();
	}
	expect(templateGuides.dashboard.intro).toContain('telemetry');
	expect(templateGuides.dashboard.intro).toContain('JSON');
});
