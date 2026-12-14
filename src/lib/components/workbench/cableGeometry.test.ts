import { describe, expect, test } from 'bun:test';
import { buildCableGeometry } from './cableGeometry';

describe('buildCableGeometry', () => {
	test('seats plug cleanly with 4 wires when fully connected', () => {
		const geom = buildCableGeometry(372, 462, 127.5, 1, 26, 42, 28);
		expect(geom.plugX).toBe(456);
		expect(geom.plugY).toBe(127.5);
		expect(geom.rotDeg).toBe(0);
		expect(geom.unpluggedAmt).toBe(0);
		expect(geom.pinOpacity).toBe(0);
		expect(geom.wires).toHaveLength(4);
	});

	test('drops and rotates plug with exposed pins when unplugged', () => {
		const geom = buildCableGeometry(372, 462, 127.5, 0, 26, 42, 28);
		expect(geom.plugX).toBeLessThan(456);
		expect(geom.plugY).toBeGreaterThan(127.5);
		expect(geom.rotDeg).toBe(28);
		expect(geom.unpluggedAmt).toBe(1);
		expect(geom.pinOpacity).toBe(1);
		expect(geom.wires).toHaveLength(4);
	});
});
