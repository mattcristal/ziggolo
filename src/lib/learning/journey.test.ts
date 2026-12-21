import { resolveRoute } from '../stores/legacyLinks';
import { expect, test } from 'bun:test';
import { ZiggoloEngine } from '../sim/engine.svelte';
import { configureRoom, configureWarning, setIntervalMs } from './activities';
import { allLessons, allProjects, chapterFor, chapters, journey, projects } from './journey';
import { initialLab } from './labs';
import { advance, overview, prepare, restore, select, status } from './progress';

test('version one migration, skipped steps, last activity, restart and reset', () => {
	const p = restore(JSON.stringify({ version: 1, active: 'light', entries: {
		board: { index: 6 }, light: { index: 0, skipped: true }, weather: { index: 99 },
		monitor: { index: 4 },
	} }));
	expect(p.version).toBe(2);
	expect(overview(p)).toMatchObject({ lessons: 1, activities: 6, built: 0, challenges: 1 });
	expect(overview(p).last?.id).toBe('board');
	expect(overview(p).next?.id).toBe('weather');
	const light = journey.find(l => l.id === 'light')!;
	expect(status(p, light)).toBe('Skipped');
	select(p, light);
	expect(status(p, light)).toBe('In progress');
	select(p, journey[0], true);
	expect(overview(p).activities).toBe(0);
	expect(overview(restore(JSON.stringify(restore()), 4, true)).returning).toBeFalse();
});

test('each project needs a running board, configured limits, verified measurements and correct answers after reload', async () => {
	let p = restore();
	for (const project of projects) {
		expect(resolveRoute('#learn/' + project.id)).toEqual({ view: 'learn', lesson: project.id });
		select(p, project);
		for (const [index, step] of project.steps.entries()) {
			p = restore(JSON.stringify(p));
			const entry = p.entries[project.id];
			expect(entry.index).toBe(index);
			const engine = new ZiggoloEngine(true);
			try {
				prepare(engine, project, entry);
				expect(advance(entry, project, engine, 0)).toBeFalse();
				if (!index) {
					engine.toggleCable1();
					if (project.id !== 'night-light') engine.toggleCable2();
					engine.sampleEnvironment();
					expect(advance(entry, project, engine)).toBeFalse();
					if (project.id === 'temperature-warning') configureWarning(engine, 26);
					else configureRoom(engine, 150);
					await Bun.sleep(320);
				} else if (step.goal === 'daylight') engine.env.lux = 900;
				else if (step.goal === 'normal') engine.env.tempC = 20;
				else if (step.goal === 'hot') engine.env.tempC = 27;
				else if (step.goal === 'heat') engine.env.tempC = 33;
				else if (!step.question) engine.env.lux = 10;
				engine.sampleEnvironment();
				expect(advance(entry, project, engine, step.question?.answer), step.goal).toBeTrue();
			} finally {
				engine.destroy();
			}
		}
	}
	expect(overview(p)).toMatchObject({ built: 3, lessons: 0, activities: 10 });
	expect(overview(p).milestones).toContain('First project completed');
	expect(overview(p).next?.id).toBe('board');
});

test('invalid project checkpoints are discarded without losing other completions', () => {
	const p = restore(JSON.stringify({ version: 2, active: 'monitor', entries: {
		board: { index: 6 }, monitor: { index: 2, circuit: { code: 'invalid' } },
	} }));
	expect(p.entries.monitor).toBeUndefined();
	expect(overview(p).lessons).toBe(1);
	for (const l of journey) p.entries[l.id] = { index: l.steps.length };
	const all = overview(restore(JSON.stringify(p)));
	expect(all.activities).toBe(all.total);
	expect(all.next).toBeUndefined();
	expect(all.concepts.length).toBe(journey.length);
});

test('the six chapters cover every activity once and resume across chapter boundaries', () => {
	expect(chapters).toHaveLength(6);
	const ids = journey.map(item => item.id);
	expect(new Set(ids).size).toBe(ids.length);
	expect(ids.sort()).toEqual([...allLessons, ...allProjects].map(item => item.id).sort());
	const p = restore();
	for (const group of chapters) {
		for (const item of group.items) {
			expect(chapterFor(item)).toBe(group);
			expect(resolveRoute('#learn/' + item.id)).toEqual({ view: 'learn', lesson: item.id });
			expect(overview(restore(JSON.stringify(p))).next).toBe(item);
			select(p, item);
			p.entries[item.id].index = item.steps.length;
		}
	}
	expect(overview(p).next).toBeUndefined();
});

test('blinking light records a real timing change and resumes at the reflection', async () => {
	const blink = journey.find(item => item.id === 'blink-light')!;
	const p = restore();
	select(p, blink);
	const e = new ZiggoloEngine(true);
	try {
		prepare(e, blink);
		const entry = p.entries[blink.id];
		const state = initialLab();
		expect(advance(entry, blink, e, undefined, state)).toBeFalse();
		setIntervalMs(e, 400);
		await Bun.sleep(950);
		expect(advance(entry, blink, e, undefined, state)).toBeTrue();
		const resumed = restore(JSON.stringify(p)).entries[blink.id];
		expect(resumed.index).toBe(1);
		expect(advance(resumed, blink, e, 0)).toBeFalse();
		expect(advance(resumed, blink, e, 1)).toBeTrue();
	} finally {
		e.destroy();
	}
});

test('weather station requires all three readings together after resuming', () => {
	const item = journey.find(item => item.id === 'weather-station')!;
	const p = restore();
	select(p, item);
	const e = new ZiggoloEngine(true);
	try {
		prepare(e, item);
		e.toggleCable1();
		e.toggleCable2();
		e.env.pressHpa = 980;
		e.sampleEnvironment();
		expect(advance(p.entries[item.id], item, e)).toBeTrue();
		const entry = restore(JSON.stringify(p)).entries[item.id];
		prepare(e, item, entry);
		expect(e.env.pressHpa).toBe(980);
		Object.assign(e.env, { pressHpa: 1010, tempC: 31, humPct: 75 });
		e.sampleEnvironment();
		expect(advance(entry, item, e)).toBeFalse();
		e.env.pressHpa = 980;
		e.sampleEnvironment();
		expect(advance(entry, item, e)).toBeTrue();
		expect(advance(entry, item, e, 1)).toBeTrue();
	} finally {
		e.destroy();
	}
});
