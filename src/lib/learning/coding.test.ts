import { afterEach, beforeEach, expect, test } from 'bun:test';
import { CodingSession, addresses } from './coding.svelte';
import { ZiggoloEngine } from '../sim/engine.svelte';
import { FIRMWARE_EXAMPLES } from '../sim/presets';
import { inspectFirmware } from '../sim/firmwareParser';

let session: CodingSession;
beforeEach(() => {
	session = new CodingSession();
	session.board.start();
});
afterEach(() => session.board.destroy());

function predict() {
	session.draft.prediction = session.challenge.choices[0];
}

test('invalid inputs never reach the board, and reset restores each complete starter', () => {
	for (const [index, raw] of ['700lux', '199', '86', '300.5', '-5'].entries()) {
		session.go(index);
		const before = session.board.flashedCode;
		session.draft.values[session.challenge.fields[0]] = raw;
		predict();
		session.run();
		expect(session.lines[0].error?.detail).toContain(raw);
		expect(session.board.flashedCode).toBe(before);
		expect(session.cycle).toBeNull();
		session.reset();
		expect(session.source).toBe(session.example.code);
		expect(session.draft.prediction).toBe('');
		expect(session.passed).toBe(false);
	}
});

test('the office requires a prediction, the specified limit and an observed dark decision', () => {
	session.run();
	expect(session.ran).toBe(false);
	predict();
	session.run();
	expect(session.passed).toBe(false);
	session.draft.values.LUX_DARK_THRESHOLD = '700.0';
	session.run();
	expect(session.cycle?.result.sample?.neopixel).toBe('#6c63ff');
	expect(session.passed).toBe(true);
	session.board.env.lux = 900;
	session.board.sampleEnvironment();
	expect(session.passed).toBe(false);
});

test('a different interval needs two actual readings at the configured cadence', async () => {
	session.go(1);
	session.draft.values.POLL_INTERVAL_MS = '250';
	predict();
	session.run();
	expect(session.passed).toBe(false);
	await Bun.sleep(310);
	expect(session.passed).toBe(true);
});

test('warning requires a changed threshold and a warning in the warm room', () => {
	session.go(2);
	predict();
	for (const [value, success] of [['28', false], ['35', false], ['31.5', true]] as const) {
		session.draft.values.TEMP_WARN_C = value;
		session.run();
		expect(session.passed).toBe(success);
	}
});

test('scanner requires an observed disappearance and return', () => {
	session.go(3);
	predict();
	session.run();
	expect(addresses(session.cycle!)).toEqual(['0x23', '0x76']);
	expect(session.passed).toBe(false);
	session.toggleWeather();
	expect(addresses(session.cycle!)).toEqual(['0x23']);
	expect(session.passed).toBe(false);
	session.toggleWeather();
	expect(session.passed).toBe(true);
});

test('smart room requires both edits and all three decisions on one run', () => {
	session.go(4);
	predict();
	session.run();
	session.testRoom(1);
	session.testRoom(2);
	expect(session.passed).toBe(false);
	session.draft.values.LUX_DARK_THRESHOLD = '500';
	session.draft.values.TEMP_WARN_C = '29.5';
	session.run();
	session.testRoom(2);
	expect(session.passed).toBe(false);
	session.testRoom(1);
	expect(session.passed).toBe(true);
	session.reset();
	expect(session.tested).toEqual([]);
});

test('switching modes and revisiting challenges preserves both unrun drafts', () => {
	const full = new ZiggoloEngine(true);
	full.code += '\n// unsaved';
	session.draft.values.LUX_DARK_THRESHOLD = '725';
	session.mode = 'full';
	session.board.destroy();
	session.mode = 'guided';
	session.board.start();
	session.go(1);
	session.go(0);
	expect(session.source).toContain('f32 = 725;');
	predict();
	session.run();
	session.mode = 'full';
	expect(full.code).toEndWith('// unsaved');
	expect(full.hasUnflashedChanges).toBe(true);
	expect(full.parsedConfig.luxDarkThreshold).toBe(80);
	full.destroy();
});

test('supported examples and values run, edited instructions and malformed literals do not', () => {
	for (const ex of FIRMWARE_EXAMPLES) {
		expect(inspectFirmware('// Bus Scanner TEMP_WARN_C = 10\n' + ex.code).config?.mode).toBe(ex.mode);
	}
	const board = session.board;
	const original = board.code;
	for (const code of [
		original.replace('80.0;', '700 + 5;'), original.replace('80.0;', '700'),
		original.replace('80.0;', '700abc;'), original.replace('0x23;', '0x88;'),
		original.replace('>= TEMP', '> TEMP'), original + '\nnew_fn();',
		FIRMWARE_EXAMPLES[2].code.replace('26.5;', '32.0;'),
	]) {
		board.code = code;
		expect(inspectFirmware(code).error).toBeDefined();
		board.flashAndRun();
		expect(board.flashedCode).toBe(original);
		expect(board.firmwareStatus).toBe('running');
	}
	board.code = original.replace('0x23;', '0x5C;').replace('28.0;', '-3.5;');
	board.flashAndRun();
	expect(board.parsedConfig.bh1750Addr).toBe(0x5c);
	expect(board.parsedConfig.tempWarnC).toBe(-3.5);
});
