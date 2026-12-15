import { expect, test } from 'bun:test';
import { explainCycle, explainLine } from './editor';
import { ZiggoloEngine } from '../sim/engine.svelte';

test('line help distinguishes instructions, comments and fixed scoring rules', () => {
	expect(explainLine('    while (true) {', 'dashboard')).toContain('repeats');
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
