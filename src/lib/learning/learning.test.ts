import { expect, test } from 'bun:test';
import { ZiggoloEngine } from '../sim/engine.svelte';
import { configureRoom } from './activities';
import { initialLab } from './labs';
import { lessons } from './lessons';
import { humidityTopic, publishTemperature, temperatureTopic } from './mqtt';
import { advance, prepare, restore, select } from './progress';
import { phases, type Goal } from './types';

test('independent lessons, retries, real measurements and checkpoint recovery across the curriculum', async () => {
	let progress = restore();
	expect(new Set(lessons.map(l => l.id)).size).toBe(9);
	for (const [i, lesson] of lessons.entries()) {
		expect(lesson.next).toBe(lessons[i + 1]?.id);
		expect([...new Set(lesson.steps.map(step => step.phase))]).toEqual([...phases]);
		select(progress, lesson);
		for (const [index, step] of lesson.steps.entries()) {
			progress = restore(JSON.stringify(progress));
			expect(progress.active).toBe(lesson.id);
			const entry = progress.entries[lesson.id];
			expect(entry.index).toBe(index);
			const e = new ZiggoloEngine(true);
			try {
				prepare(e, lesson, entry);
				const outcome = initialLab();
				if (step.lab === 'mqtt') {
					const session = outcome.mqtt;
					const proceed = () => advance(entry, lesson, e, undefined, outcome);
					publishTemperature(session, null);
					expect(session.dashboard).toBeNull();
					publishTemperature(session, e.latest);
					expect(session.dashboard?.number).toBe(1);
					session.phoneTopic = temperatureTopic;
					expect(session.phone).toBeNull();
					expect(proceed()).toBeFalse();
					publishTemperature(session, e.latest);
					expect(session.phone).toEqual(session.dashboard);
					expect(session.phone?.number).toBe(2);
					session.phoneTopic = humidityTopic;
					publishTemperature(session, e.latest);
					expect(proceed()).toBeFalse();
					e.env.tempC = 30;
					e.sampleEnvironment();
					expect(proceed()).toBeFalse();
					publishTemperature(session, e.latest);
					expect(session.phone?.number).toBe(2);
					expect(session.dashboard).toEqual({ number: 4, topic: temperatureTopic, payload: '30.0 °C' });
				}
				if (step.question) {
					expect(advance(entry, lesson, e, (step.question.answer + 1) % step.question.choices.length)).toBeFalse();
					expect(entry.index).toBe(index);
				}
				if (step.goal) {
					expect(advance(entry, lesson, e)).toBeFalse();
					await perform(e, step.goal);
				}
				expect(advance(entry, lesson, e, step.question?.answer, outcome), lesson.id + ' ' + step.phase).toBeTrue();
			} finally {
				e.destroy();
			}
		}
	}
	expect(lessons.every(l => progress.entries[l.id].index === l.steps.length)).toBeTrue();
	select(progress, lessons[1], true);
	expect(progress.entries.light).toEqual({ index: 0, skipped: false });
	expect(progress.entries.board.index).toBe(lessons[0].steps.length);
});

async function perform(e: ZiggoloEngine, goal: Goal) {
	switch (goal) {
		case 'power': e.powerOn(); break;
		case 'dark': e.toggleCable1(); e.env.lux = 25; break;
		case 'bright': e.env.lux = 300; break;
		case 'pressure': e.toggleCable2(); e.env.pressHpa = 980; break;
		case 'tropical': e.env.tempC = 30; e.env.humPct = 70; break;
		case 'messages': e.env.lux = 200; e.env.tempC = 29; break;
		case 'rise': e.env.tempC = 32; break;
		case 'missing':
		case 'repair': e.toggleCable2(); break;
		case 'night': e.env.lux = 20; break;
		case 'heat': e.env.tempC = 33; break;
		case 'configure':
			e.powerAndConnectAll();
			configureRoom(e, 400);
			await Bun.sleep(310);
			break;
		case 'edit':
		case 'office':
			e.code = e.code.replace(/LUX_DARK_THRESHOLD: f32 = [0-9.]+/, 'LUX_DARK_THRESHOLD: f32 = ' + (goal === 'office' ? 800 : 200) + '.0');
			e.flashAndRun();
			await Bun.sleep(310);
	}
	e.sampleEnvironment();
}

test('rejects unsupported checkpoint code without resetting other lessons', () => {
	const saved = restore(null, 1);
	saved.entries.light = { index: 2, circuit: {
		power: true, light: false, weather: false, lux: 640, tempC: 22, humPct: 45, pressHpa: 1010,
		code: 'unsupported code',
	} };
	const recovered = restore(JSON.stringify(saved));
	expect(recovered.entries.light).toBeUndefined();
	expect(recovered.entries.board.index).toBe(lessons[0].steps.length);
});

test('invalid records are ignored and original onboarding can resume', () => {
	for (const raw of ['{', 'null', '{"version":2}', '{"version":1,"entries":{"board":{"index":-1},"light":{"index":3,"circuit":{}}}}']) {
		expect(restore(raw)).toEqual(restore());
	}
	expect(restore(null, 2).active).toBe('light');
	expect(restore(null, 4).active).toBe('weather');
});

test('skip, return and restart leave the Playground unchanged', async () => {
	const playground = new ZiggoloEngine();
	playground.code = 'unsaved draft';
	playground.env.lux = 444;
	playground.toggleCable2();
	playground.powerOff();
	const p = restore();
	select(p, lessons[0]);
	p.entries.board.skipped = true;
	select(p, lessons[1]);
	const saved = restore(JSON.stringify(p));
	expect(saved.entries.board.skipped).toBeTrue();
	select(saved, lessons[0]);
	expect(saved.entries.board.skipped).toBeFalse();
	const e = new ZiggoloEngine(true);
	prepare(e, lessons[0]);
	expect(await e.connectSerial()).toBe('cancelled');
	e.powerAndConnectAll();
	e.env.lux = 0;
	e.destroy();
	expect(playground.code).toBe('unsaved draft');
	expect(playground.env.lux).toBe(444);
	expect(playground.cable2Connected).toBeFalse();
	expect(playground.usbConnected).toBeFalse();
	playground.destroy();
});
