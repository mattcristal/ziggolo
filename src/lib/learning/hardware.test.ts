import { expect, test } from 'bun:test';
import { HARDWARE_DOC_TOPICS } from '../data/hardwareDocs';
import { changeCable, discoveries, practiceBoard } from './hardware';
import { explain, ledColor, trialCycle } from './howItWorks';

test('each hardware guide has a discovery and a matching replay', () => {
	const board = practiceBoard();
	try {
		for (const { id } of HARDWARE_DOC_TOPICS) {
			const discovery = discoveries[id];
			expect(discovery.purpose).toBeTruthy();
			expect(discovery.task).toBeTruthy();
			expect(discovery.failure).toBeTruthy();
			expect(explain(board.latestCycle!, discovery.topic).length).toBeGreaterThan(1);
		}
	} finally {
		board.destroy();
	}
});

test('practice separates a zero reading from cable loss and an address mismatch', () => {
	const board = practiceBoard();
	const other = practiceBoard();
	try {
		board.env.lux = 0;
		board.sampleEnvironment();
		expect(board.latest?.lux).toBe(0);
		expect(ledColor(board.latestCycle!).name).toBe('Purple');
		changeCable(board, 'first');
		expect(board.latest).toMatchObject({ lux: null, temp_c: null });
		expect(ledColor(board.latestCycle!).name).toBe('Pink');
		changeCable(board, 'first');
		changeCable(board, 'second');
		expect(board.latest).toMatchObject({ lux: 0, temp_c: null });
		changeCable(board, 'second');
		changeCable(board, 'address');
		expect(board.latest).toMatchObject({ lux: null, bme280_ok: true });
		const steps = explain(board.latestCycle!, 'system');
		expect(steps.find(step => step.missing === 'light')?.caption).toContain('0x5C');
		expect(steps.filter(step => step.transfer).map(step => step.transfer?.sensor)).toEqual(['weather', 'weather']);
		expect(other.latest).toMatchObject({ lux: 640, bme280_ok: true });
		expect(other.bh1750AddrHigh).toBeFalse();
	} finally {
		board.destroy();
		other.destroy();
	}
});

test('a paused practice board holds its last output until it resumes', () => {
	const board = practiceBoard();
	try {
		board.toggleRunPause();
		board.env.lux = 20;
		board.sampleEnvironment();
		expect(board.latestCycle).toBeNull();
		expect(board.latest?.lux).toBe(640);
		board.toggleRunPause();
		board.sampleEnvironment();
		expect(board.latest?.lux).toBe(20);
		board.powerOff();
		expect(board.latestCycle).toBeNull();
		board.powerOn();
		expect(ledColor(board.latestCycle!).name).toBe('Purple');
	} finally {
		board.destroy();
	}
});

test('whole-system trials retain all four inputs, follow the decoded readings and preserve the original', () => {
	const board = practiceBoard();
	try {
		const base = board.latestCycle!;
		const before = JSON.stringify(base);
		const trial = trialCycle(base, { lux: 25, tempC: 35, humPct: 70, pressHpa: 980 });
		const steps = explain(trial, 'system');
		expect(steps[0].focus).toBe('room');
		expect(steps.filter(s => s.transfer).map(s => s.transfer)).toEqual([
			{ sensor: 'light', direction: 'request' }, { sensor: 'light', direction: 'reply' },
			{ sensor: 'weather', direction: 'request' }, { sensor: 'weather', direction: 'reply' }
		]);
		expect(steps.slice(-5).map(s => s.part ?? s.focus)).toEqual(['sram', 'core0', 'core0', 'led', 'timers']);
		for (const value of ['25 lux', '35 °C', '70% humidity', '980 hPa']) {
			expect(steps.at(-5)?.caption).toContain(value);
		}
		expect(steps.at(-2)?.title).toBe('Red LED');
		const cool = trialCycle(trial, { tempC: 21 });
		expect(cool.result.sampled).toMatchObject({ lux: 25, humPct: 70, pressHpa: 980 });
		expect(ledColor(cool).name).toBe('Purple');
		expect(JSON.stringify(base)).toBe(before);
	} finally {
		board.destroy();
	}
});
