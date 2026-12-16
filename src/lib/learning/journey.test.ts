import { expect, test } from 'bun:test';
import { ZiggoloEngine } from '../sim/engine.svelte';
import { resolveRoute } from '../stores/navigation';
import { configureRoom, configureWarning } from './activities';
import { journey, projects } from './journey';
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
	expect(status(p, journey[1])).toBe('Skipped');
	select(p, journey[1]);
	expect(status(p, journey[1])).toBe('In progress');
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
	expect(overview(p).next?.id).toBe('processor');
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
