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
	test('computes dew point accurately in Celsius and clamps extreme humidity', () => {
		expect(computeDewPointC(20, 50)).toBeCloseTo(9.3, 1);
		expect(computeDewPointC(25, 100)).toBeCloseTo(25.0, 1);
		// Clamped at 1% minimum and 100% maximum
		expect(computeDewPointC(20, 0)).toBe(computeDewPointC(20, 1));
		expect(computeDewPointC(20, -10)).toBe(computeDewPointC(20, 1));
		expect(computeDewPointC(20, 150)).toBeCloseTo(20.0, 1);
	});

	test('computes barometric altitude relative to default and custom sea level', () => {
		expect(computeAltitudeMeters(1013.25)).toBeCloseTo(0, 1);
		expect(computeAltitudeMeters(986.4)).toBeGreaterThan(200);
		// Higher than sea-level pressure yields negative elevation
		expect(computeAltitudeMeters(1030)).toBeLessThan(0);
		// Custom sea-level reference
		expect(computeAltitudeMeters(1000, 1000)).toBeCloseTo(0, 1);
		// Very low pressure clamps ratio at 0.1 without NaN
		expect(Number.isFinite(computeAltitudeMeters(0))).toBe(true);
		expect(computeAltitudeMeters(0)).toBe(computeAltitudeMeters(101.325));
	});

	test('scores workspace comfort across Optimal, Moderate, Alert, boundary, and null cases', () => {
		const optimal = computeWorkspaceComfort(22.5, 48, 500);
		expect(optimal.score).toBe(100);
		expect(optimal.label).toBe('Optimal');
		expect(optimal.reasons).toEqual(['Readings are within the suggested ranges']);

		// Exact comfort boundaries incur zero penalties
		const boundary = computeWorkspaceComfort(19, 35, 120);
		expect(boundary.score).toBe(100);
		const upperBoundary = computeWorkspaceComfort(25, 65, 5000);
		expect(upperBoundary.score).toBe(100);

		// Moderate tier (chilly + dry air)
		const moderate = computeWorkspaceComfort(15, 22, 400);
		expect(moderate.score).toBeGreaterThanOrEqual(55);
		expect(moderate.score).toBeLessThan(80);
		expect(moderate.label).toBe('Moderate');
		expect(moderate.reasons.some((r) => r.startsWith('Chilly'))).toBe(true);
		expect(moderate.reasons.some((r) => r.startsWith('Dry air'))).toBe(true);

		// High glare penalty
		const glare = computeWorkspaceComfort(22, 50, 20000);
		expect(glare.score).toBe(80);
		expect(glare.reasons).toEqual(['High glare (20000 lx)']);

		// Alert tier (hot + humid + dark)
		const alert = computeWorkspaceComfort(35, 88, 10);
		expect(alert.score).toBeLessThan(55);
		expect(alert.label).toBe('Alert');
		expect(alert.reasons.length).toBe(3);

		// Penalty caps keep score clamped >= 0
		const extreme = computeWorkspaceComfort(-30, 0, 0);
		expect(extreme.score).toBeGreaterThanOrEqual(0);
		expect(extreme.score).toBeLessThanOrEqual(100);

		expect(computeWorkspaceComfort(null, null, null)).toBeNull();
		expect(computeWorkspaceComfort(22, 50, null)).toBeNull();
		expect(computeWorkspaceComfort(null, null, 640)).toBeNull();
	});

	test('classifies all light and pressure ranges including exact boundaries', () => {
		expect(classifyLight(0).label).toBe('Pitch Dark');
		expect(classifyLight(9.9).label).toBe('Pitch Dark');
		expect(classifyLight(10).label).toBe('Dim / Night');
		expect(classifyLight(79.9).label).toBe('Dim / Night');
		expect(classifyLight(80).label).toBe('Indoor Ambient');
		expect(classifyLight(299.9).label).toBe('Indoor Ambient');
		expect(classifyLight(300).label).toBe('Bright Desk');
		expect(classifyLight(999.9).label).toBe('Bright Desk');
		expect(classifyLight(1000).label).toBe('Overcast / Window');
		expect(classifyLight(9999.9).label).toBe('Overcast / Window');
		expect(classifyLight(10000).label).toBe('Direct Sunlight');

		expect(classifyPressure(985)).toBe('Storm / Low');
		expect(classifyPressure(994.9)).toBe('Storm / Low');
		expect(classifyPressure(995)).toBe('Unsettled');
		expect(classifyPressure(1008.9)).toBe('Unsettled');
		expect(classifyPressure(1009)).toBe('Fair / Stable');
		expect(classifyPressure(1022)).toBe('Fair / Stable');
		expect(classifyPressure(1022.1)).toBe('High Pressure');
		expect(classifyPressure(1040)).toBe('High Pressure');
	});

	test('converts RGB <-> Hex and formats hex bytes with clamping and masking', () => {
		expect(rgbToHex(16, 214, 148)).toBe('#10d694');
		expect(rgbToHex(-10, 300, 127.6)).toBe('#00ff80');

		expect(hexToRgb('#10d694')).toEqual({ r: 16, g: 214, b: 148 });
		expect(hexToRgb('  FF4444  ')).toEqual({ r: 255, g: 68, b: 68 });
		expect(hexToRgb('#fff')).toBeNull();
		expect(hexToRgb('#1234567')).toBeNull();
		expect(hexToRgb('not-a-color')).toBeNull();

		expect(formatHexBytes([])).toBe('—');
		expect(formatHexBytes([0x00, 0x01, 0xf7, 0x1ff])).toBe('0x00 0x01 0xF7 0xFF');
	});
});
