import { expect, test } from 'bun:test';
import { baseline, schedule } from './cores';

test('single core runs in order', () => {
	expect(baseline.jobs.map(job => job.end)).toEqual([4, 7, 9, 11]);
	expect(baseline.lanes[0].waiting).toBe(0);
});

test('dashboard and display overlap statistics while alert waits for average', () => {
	const plan = schedule(1, ['B', 'C']);
	expect(plan.jobs.map(job => job.start)).toEqual([0, 0, 3, 4]);
	expect(plan.total).toBe(6);
	expect(plan.lanes.map(lane => [lane.busy, lane.waiting])).toEqual([[6, 0], [5, 1]]);
	expect(schedule(1, ['D']).jobs[3].start).toBe(4);
});

test('every assignment reproduces its results and conserves work', () => {
	for (let mask = 0; mask < 8; mask++) {
		const ids = ['B', 'C', 'D'].filter((_, i) => mask & (1 << i));
		const plan = schedule(1, ids);
		expect(schedule(1, ids)).toEqual(plan);
		expect(plan.lanes.flatMap(l => l.slots).filter(Boolean)).toHaveLength(11);
		expect(plan.jobs[3].start).toBeGreaterThanOrEqual(plan.jobs[0].end);
	}
});

test('reader waits for publication and writer waits for slot release', () => {
	const plan = schedule(2);
	expect(plan.jobs.map(job => [job.core, job.start, job.end])).toEqual([
		[0, 0, 2], [1, 2, 5], [0, 5, 7], [1, 7, 10]
	]);
	expect(plan.lanes.map(lane => lane.waiting)).toEqual([6, 4]);
});
