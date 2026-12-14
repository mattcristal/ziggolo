import { describe, expect, test } from 'bun:test';
import {
	classifyLight,
	classifyPressure,
	computeAltitudeMeters,
	computeDewPointC,
	computeWorkspaceComfort,
	formatHexBytes,
	hexToRgb,
	rgbToHex,
} from './metrics';

describe('metrics', () => {
	test('computes dew point accurately in Celsius', () => {
		expect(computeDewPointC(20, 50)).toBeCloseTo(9.3, 1);
		expect(computeDewPointC(25, 100)).toBeCloseTo(25.0, 1);
	});

	test('computes barometric altitude relative to sea level', () => {
		expect(computeAltitudeMeters(1013.25)).toBeCloseTo(0, 1);
		expect(computeAltitudeMeters(986.4)).toBeGreaterThan(200);
	});

	test('scores workspace comfort appropriately', () => {
		const optimal = computeWorkspaceComfort(22.5, 48, 500);
		expect(optimal.score).toBe(100);
		expect(optimal.label).toBe('Optimal');

		const alert = computeWorkspaceComfort(35, 88, 10);
		expect(alert.score).toBeLessThan(55);
		expect(alert.label).toBe('Alert');
		expect(alert.reasons.length).toBe(3);
	});

	test('classifies light and pressure ranges', () => {
		expect(classifyLight(5).label).toBe('Pitch Dark');
		expect(classifyLight(640).label).toBe('Bright Desk');
		expect(classifyLight(15000).label).toBe('Direct Sunlight');
		expect(classifyPressure(985)).toBe('Storm / Low');
		expect(classifyPressure(1015)).toBe('Fair / Stable');
	});

	test('converts RGB <-> Hex and formats hex bytes', () => {
		expect(rgbToHex(16, 214, 148)).toBe('#10d694');
		expect(hexToRgb('#10d694')).toEqual({ r: 16, g: 214, b: 148 });
		expect(hexToRgb('ff4444')).toEqual({ r: 255, g: 68, b: 68 });
		expect(hexToRgb('not-a-color')).toBeNull();
		expect(formatHexBytes([])).toBe('—');
		expect(formatHexBytes([0x01, 0xf7])).toBe('0x01 0xF7');
	});
});
