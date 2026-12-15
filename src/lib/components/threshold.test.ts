import { expect, test } from 'bun:test';
import { crossedThreshold } from './threshold';

test('a crossing includes reaching the limit from below and leaving it towards darkness', () => {
	expect(crossedThreshold(79, 80, 80)).toBeTrue();
	expect(crossedThreshold(80, 79, 80)).toBeTrue();
	expect(crossedThreshold(81, 80, 80)).toBeFalse();
	expect(crossedThreshold(0, 25, 80)).toBeFalse();
	expect(crossedThreshold(0, 100, 80)).toBeTrue();
});

test('missing samples, invalid values and disabled limits never trigger a crossing', () => {
	for (const missing of [null, undefined, NaN, Infinity]) {
		expect(crossedThreshold(missing, 90, 80)).toBeFalse();
		expect(crossedThreshold(10, missing, 80)).toBeFalse();
	}
	expect(crossedThreshold(10, 90)).toBeFalse();
});
