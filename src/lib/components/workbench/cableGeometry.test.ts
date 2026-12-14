import { describe, expect, test } from 'bun:test';
import { activateOnKey, buildCableGeometry } from './cableGeometry';

describe('buildCableGeometry', () => {
	test('seats plug cleanly with 4 wires when fully connected', () => {
		const geom = buildCableGeometry(372, 462, 127.5, 1, 26, 42, 28);
		expect(geom.plugX).toBe(456);
		expect(geom.plugY).toBe(127.5);
		expect(geom.rotDeg).toBe(0);
		expect(geom.unpluggedAmt).toBe(0);
		expect(geom.pinOpacity).toBe(0);
		expect(geom.labelY).toBe(158);
		expect(geom.wires).toHaveLength(4);
		for (const d of geom.wires) {
			expect(d).toMatch(/^M \d+\.\d+ \d+\.\d+ C /);
		}
	});

	test('drops and rotates plug with exposed pins when unplugged', () => {
		const geom = buildCableGeometry(372, 462, 127.5, 0, 26, 42, 28);
		expect(geom.plugX).toBeLessThan(456);
		expect(geom.plugY).toBeCloseTo(169.5, 5);
		expect(geom.rotDeg).toBe(28);
		expect(geom.unpluggedAmt).toBe(1);
		expect(geom.pinOpacity).toBe(1);
		expect(geom.labelY).toBeCloseTo(202, 5);
		expect(geom.wires).toHaveLength(4);
	});

	test('ramps pinOpacity smoothly between 5% and 30% unplugged', () => {
		const early = buildCableGeometry(372, 462, 127.5, 0.96, 26, 42, 28); // u = 0.04
		expect(early.pinOpacity).toBe(0);

		const mid = buildCableGeometry(372, 462, 127.5, 0.825, 26, 42, 28); // u = 0.175
		expect(mid.pinOpacity).toBeCloseTo(0.5, 2);

		const full = buildCableGeometry(372, 462, 127.5, 0.7, 26, 42, 28); // u = 0.30
		expect(full.pinOpacity).toBe(1);
	});

	test('handles spring overshoot (>1), undershoot (<0), and narrow socket span', () => {
		// Spring overshoot past seated position (connectedProgress = 1.1)
		const overshoot = buildCableGeometry(372, 462, 127.5, 1.1, 26, 42, 28);
		expect(overshoot.unpluggedAmt).toBe(0);
		expect(overshoot.plugX).toBe(456);
		expect(overshoot.plugY).toBe(127.5);
		expect(overshoot.rotDeg).toBeCloseTo(-2.8, 5);

		// Spring undershoot past fully unplugged (connectedProgress = -0.2)
		const undershoot = buildCableGeometry(372, 462, 127.5, -0.2, 26, 42, 28);
		expect(undershoot.unpluggedAmt).toBe(1);
		expect(undershoot.labelY).toBeCloseTo(158 + 1.08 * 44, 5);

		// Narrow span still generates valid cubic bezier curves
		const narrow = buildCableGeometry(100, 115, 100, 0, 26, 42, 28);
		expect(narrow.wires).toHaveLength(4);
	});
});

describe('activateOnKey', () => {
	test('invokes action and calls preventDefault for Enter and Space', () => {
		for (const key of ['Enter', ' ']) {
			let called = 0;
			let prevented = false;
			const fakeEvent = {
				key,
				preventDefault: () => {
					prevented = true;
				},
			} as unknown as KeyboardEvent;

			activateOnKey(fakeEvent, () => {
				called += 1;
			});

			expect(called).toBe(1);
			expect(prevented).toBe(true);
		}
	});

	test('ignores non-activation keys without preventing default', () => {
		for (const key of ['Escape', 'Tab', 'ArrowDown', 'a']) {
			let called = 0;
			let prevented = false;
			const fakeEvent = {
				key,
				preventDefault: () => {
					prevented = true;
				},
			} as unknown as KeyboardEvent;

			activateOnKey(fakeEvent, () => {
				called += 1;
			});

			expect(called).toBe(0);
			expect(prevented).toBe(false);
		}
	});
});
