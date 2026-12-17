import { expect, test } from 'bun:test';
import { sensorTrend } from './sensorTrend';

test('waits for three readings after a gap', () => {
	expect(sensorTrend([], 0.2)).toBeNull();
	expect(sensorTrend([10, 12, null], 0.2)).toBeNull();
	expect(sensorTrend([10, null, 20, 21], 0.2)).toBeNull();
	expect(sensorTrend([10, null, 20, 21, 22], 0.2)).toBe('Rising');
});

test('uses only recent readings and ignores small fluctuations', () => {
	expect(sensorTrend([10, 23, 23, 23.1, 23, 23, 23.1], 0.2)).toBe('Stable');
	expect(sensorTrend([1000, 1008, 1015], 2, 0.02)).toBe('Stable');
	expect(sensorTrend([1000, 950, 930], 2, 0.02)).toBe('Falling');
	expect(sensorTrend([0, 0.8, 1], 2, 0.02)).toBe('Stable');
});
