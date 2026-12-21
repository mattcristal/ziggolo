import { resolveRoute } from '../stores/legacyLinks';
import { expect, test } from 'bun:test';
import { termParts } from '../data/glossary';
import { ZiggoloEngine } from '../sim/engine.svelte';
import { programWithLimit, setIntervalMs } from './activities';
import { explain } from './howItWorks';
import { initialLab, runTurn, transfer } from './labs';
import { advance as count } from './memory';
import { chapter, smartLight } from './microcontroller';
import { advance, overview, prepare, restore, select, status } from './progress';
import { phases } from './types';

test('chapter lessons have six phases, glossary links, feedback and direct routes', () => {
	expect(chapter.length).toBe(8);
	for (const lesson of chapter) {
		expect(lesson.steps.map(step => step.phase)).toEqual([...phases]);
		expect(lesson.minutes).toBeWithin(2, 6);
		expect(lesson.example).toBeTruthy();
		expect(resolveRoute('#learn/' + lesson.id)).toEqual({ view: 'learn', lesson: lesson.id });
		for (const step of lesson.steps) {
			const terms = step.terms ?? {};
			expect(Object.keys(terms).sort()).toEqual(termParts(step.text, terms).flatMap(p => p.id ?? []).sort());
			if (step.question) expect(step.question.feedback).toBeTruthy();
			if (step.lab) expect(step.success).toBeTruthy();
		}
	}
});

test('each step resumes independently and requires an answer or a verified experiment', async () => {
	let progress = restore();
	for (const lesson of [...chapter, smartLight]) {
		select(progress, lesson);
		for (const [index, step] of lesson.steps.entries()) {
			progress = restore(JSON.stringify(progress));
			const entry = progress.entries[lesson.id];
			expect(entry.index).toBe(index);
			const e = new ZiggoloEngine(true);
			const state = initialLab();
			const proceed = () => advance(entry, lesson, e, step.question?.answer, state);
			try {
				prepare(e, lesson, entry);
				if (step.question) expect(advance(entry, lesson, e, 1 - step.question.answer)).toBeFalse();
				if (step.lab) expect(proceed()).toBeFalse();
				switch (step.lab) {
					case 'pause':
						e.toggleRunPause();
						e.sampleEnvironment();
						expect(proceed()).toBeFalse();
						e.toggleRunPause();
						break;
					case 'processor':
					case 'signal':
						state.index = explain(e.latestCycle!, step.lab === 'signal' ? 'light' : 'processor').length - 2;
						expect(proceed()).toBeFalse();
						state.index++;
						break;
					case 'memory':
						state.counter = count(count(count(state.counter, 'start'), 'tick'), 'cut');
						expect(proceed()).toBeFalse();
						if (state.counter.phase === 'off') state.counter.prediction = 'Program only';
						state.counter = count(state.counter, 'connect');
						break;
					case 'interval':
						setIntervalMs(e, 400);
						e.sampleEnvironment();
						expect(proceed()).toBeFalse();
						await Bun.sleep(460);
						break;
					case 'equal':
						e.env.lux = 90;
						e.sampleEnvironment();
						expect(proceed()).toBeFalse();
						e.env.lux = 80;
						e.sampleEnvironment();
						break;
					case 'below':
					case 'nightfall':
						e.env.lux = 50;
						expect(proceed()).toBeFalse();
						e.sampleEnvironment();
						break;
					case 'cores':
						runTurn(state, false);
						expect(proceed()).toBeFalse();
						runTurn(state, true);
						break;
					case 'helpers':
						for (let i = 0; i < 3; i++) transfer(state);
						expect(proceed()).toBeFalse();
						transfer(state);
						break;
					case 'store':
						state.brightness = 0;
						expect(proceed()).toBeFalse();
						state.brightness = e.latest!.lux;
						break;
					case 'limit': e.loadLesson(programWithLimit(150)); break;
				}
				expect(proceed(), lesson.id + ' ' + step.phase).toBeTrue();
			} finally {
				e.destroy();
			}
		}
		expect(status(restore(JSON.stringify(progress)), lesson)).toBe('Completed');
	}
	expect(overview(progress)).toMatchObject({ lessons: 8, built: 1, activities: 53 });
});

test('existing completions and coding progress survive the new chapter and project restart', () => {
	const saved = restore(JSON.stringify({ version: 2, active: 'monitor', coding: [0, 3], entries: {
		board: { index: 6 }, 'night-light': { index: 3 }, monitor: { index: 4 }
	} }));
	expect(overview(saved).next?.id).toBe('blink-light');
	select(saved, smartLight, true);
	const resumed = restore(JSON.stringify(saved));
	expect(resumed.coding).toEqual([0, 3]);
	expect(overview(resumed)).toMatchObject({ lessons: 1, built: 2, next: smartLight });
});
