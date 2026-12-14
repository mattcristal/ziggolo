import { afterEach, beforeEach, describe, expect, jest, test } from 'bun:test';
import { WorkbenchController, type WorkbenchSource } from './workbenchState.svelte';

function defaultSource(overrides: Partial<WorkbenchSource> = {}): WorkbenchSource {
	return {
		cable1Connected: true,
		cable2Connected: true,
		bootselPressed: false,
		bootloaderMode: false,
		resetSeq: 0,
		running: true,
		lastI2CPulseAt: 0,
		...overrides,
	};
}

function makeFakeElement(rect: Partial<DOMRect> = {}): Element {
	const full = {
		left: 10,
		top: 20,
		right: 110,
		bottom: 70,
		width: 100,
		height: 50,
		x: 10,
		y: 20,
		...rect,
	};
	return {
		getBoundingClientRect: () => full,
	} as unknown as Element;
}

describe('WorkbenchController', () => {
	let controller: WorkbenchController | null = null;

	beforeEach(() => {
		jest.useFakeTimers();
	});

	afterEach(() => {
		controller?.destroy();
		controller = null;
		jest.useRealTimers();
	});

	test('initializes springs and derived geometry from initial hardware state', () => {
		controller = new WorkbenchController(
			defaultSource({ cable1Connected: true, cable2Connected: false, running: false })
		);

		expect(controller.cable1Spring.current).toBe(1);
		expect(controller.cable2Spring.current).toBe(0);
		expect(controller.bootselDepth).toBe(0);
		expect(controller.resetDepth).toBe(0);
		expect(controller.pausedBadgeVal).toBe(1);
		expect(controller.pausedDimOpacity).toBeCloseTo(0.22, 5);
		expect(controller.cable1Geom.unpluggedAmt).toBe(0);
		expect(controller.cable2Geom.unpluggedAmt).toBe(1);
	});

	test('suppresses paused badge initially when in bootloader mode', () => {
		controller = new WorkbenchController(
			defaultSource({ running: false, bootloaderMode: true })
		);
		expect(controller.pausedBadgeVal).toBe(0);
	});

	test('flashes bus indicator on positive pulse key and clears after 220ms', () => {
		controller = new WorkbenchController(defaultSource());

		controller.onBusPulse(0);
		expect(controller.busFlashing).toBe(false);

		controller.onBusPulse(12345);
		expect(controller.busFlashing).toBe(true);

		jest.advanceTimersByTime(219);
		expect(controller.busFlashing).toBe(true);

		jest.advanceTimersByTime(1);
		expect(controller.busFlashing).toBe(false);
	});

	test('syncCable1 and syncCable2 update springs, emit plug/unplug bursts, and auto-clear', () => {
		controller = new WorkbenchController(defaultSource());

		// No-op when state hasn't changed
		controller.syncCable1(true);
		expect(controller.cable1Burst).toBeNull();

		// Unplug Cable #1
		controller.syncCable1(false);
		expect(controller.cable1Spring.target).toBe(0);
		expect(controller.cable1Spring.stiffness).toBe(0.13);
		expect(controller.cable1Spring.damping).toBe(0.38);
		expect(controller.cable1Burst?.kind).toBe('unplug');

		// Replug Cable #1
		controller.syncCable1(true);
		expect(controller.cable1Spring.target).toBe(1);
		expect(controller.cable1Spring.stiffness).toBe(0.24);
		expect(controller.cable1Spring.damping).toBe(0.76);
		expect(controller.cable1Burst?.kind).toBe('plug');

		jest.advanceTimersByTime(520);
		expect(controller.cable1Burst).toBeNull();

		// Unplug Cable #2 and replug
		controller.syncCable2(false);
		expect(controller.cable2Burst?.kind).toBe('unplug');
		expect(controller.cable2Spring.target).toBe(0);

		controller.syncCable2(true);
		expect(controller.cable2Burst?.kind).toBe('plug');
		expect(controller.cable2Spring.target).toBe(1);

		jest.advanceTimersByTime(520);
		expect(controller.cable2Burst).toBeNull();
	});

	test('syncBootsel emits ripple and updates spring target', () => {
		controller = new WorkbenchController(defaultSource());

		controller.syncBootsel(false);
		expect(controller.bootselRipple).toBeNull();

		controller.syncBootsel(true);
		expect(controller.bootselSpring.target).toBe(1);
		expect(controller.bootselRipple?.pressed).toBe(true);

		jest.advanceTimersByTime(460);
		expect(controller.bootselRipple).toBeNull();
	});

	test('syncReset triggers momentary press spring and reset burst', () => {
		controller = new WorkbenchController(defaultSource());

		controller.syncReset(0, false);
		expect(controller.resetBurst).toBeNull();

		controller.syncReset(1, true);
		expect(controller.resetSpring.target).toBe(1);
		expect(controller.resetBurst?.bootloader).toBe(true);

		jest.advanceTimersByTime(135);
		expect(controller.resetSpring.target).toBe(0);
		expect(controller.resetBurst).not.toBeNull();

		jest.advanceTimersByTime(545);
		expect(controller.resetBurst).toBeNull();
	});

	test('syncRunState updates springs and suppresses runBurst in bootloader mode', () => {
		controller = new WorkbenchController(defaultSource({ running: true }));

		// Entering bootloader stops running without emitting normal runBurst
		controller.syncRunState(false, true);
		expect(controller.runSpring.target).toBe(0);
		expect(controller.pausedBadgeSpring.target).toBe(0);
		expect(controller.runBurst).toBeNull();

		// Resuming outside bootloader emits runBurst
		controller.syncRunState(true, false);
		expect(controller.runSpring.target).toBe(1);
		expect(controller.runBurst?.running).toBe(true);

		// Pausing outside bootloader shows paused badge and emits runBurst
		controller.syncRunState(false, false);
		expect(controller.pausedBadgeSpring.target).toBe(1);
		expect(controller.runBurst?.running).toBe(false);

		jest.advanceTimersByTime(760);
		expect(controller.runBurst).toBeNull();
	});

	test('manages hover card open delay, immediate mode, dialog blocking, and hide delay', () => {
		controller = new WorkbenchController(defaultSource());
		const el1 = makeFakeElement({ left: 10, top: 20, right: 90, bottom: 60, width: 80, height: 40 });
		const el2 = makeFakeElement({ left: 200, top: 30, right: 320, bottom: 80, width: 120, height: 50 });

		// Blocked when docs dialog is open
		controller.showHover('rp2350', el1, true);
		jest.advanceTimersByTime(100);
		expect(controller.hoveredId).toBeNull();

		// Delayed open (70ms) when nothing hovered yet
		controller.showHover('rp2350', el1, false);
		expect(controller.hoveredId).toBeNull();
		jest.advanceTimersByTime(70);
		expect(controller.hoveredId).toBe('rp2350');
		expect(controller.hoverAnchor).toEqual({
			left: 10,
			top: 20,
			right: 90,
			bottom: 60,
			width: 80,
			height: 40,
		});

		// Switching targets while already hovered updates immediately
		controller.showHover('bh1750', el2, false);
		expect(controller.hoveredId).toBe('bh1750');
		expect(controller.hoverAnchor?.left).toBe(200);

		// Hiding a mismatched id does nothing
		controller.scheduleHideHover('rp2350');
		jest.advanceTimersByTime(90);
		expect(controller.hoveredId).toBe('bh1750');

		// Hiding the active id clears after 90ms
		controller.scheduleHideHover('bh1750');
		jest.advanceTimersByTime(89);
		expect(controller.hoveredId).toBe('bh1750');
		jest.advanceTimersByTime(1);
		expect(controller.hoveredId).toBeNull();
		expect(controller.hoverAnchor).toBeNull();

		// Immediate open (e.g. keyboard focus)
		controller.showHover('bme280', el1, false, true);
		expect(controller.hoveredId).toBe('bme280');

		// clearHover cancels pending timers and clears immediately
		controller.clearHover();
		expect(controller.hoveredId).toBeNull();
		expect(controller.hoverAnchor).toBeNull();
	});

	test('destroy cancels all pending timers cleanly', () => {
		controller = new WorkbenchController(defaultSource());
		const el = makeFakeElement();

		controller.onBusPulse(1);
		controller.showHover('rp2350', el, false);
		controller.destroy();

		jest.advanceTimersByTime(1000);
		// Hover open timer was cancelled before firing
		expect(controller.hoveredId).toBeNull();
	});

	test('syncUsb updates USB cable spring, burst feedback, and suppresses paused badge when unpowered', () => {
		controller = new WorkbenchController(defaultSource({ usbConnected: false, running: false }));
		expect(controller.usbSpring.current).toBe(0);
		expect(controller.usbGeom.unpluggedAmt).toBe(1);
		expect(controller.pausedBadgeVal).toBe(0);

		controller.syncUsb(true);
		expect(controller.usbSpring.target).toBe(1);
		expect(controller.usbBurst?.kind).toBe('plug');

		jest.advanceTimersByTime(520);
		expect(controller.usbBurst).toBeNull();

		controller.syncUsb(false);
		expect(controller.usbSpring.target).toBe(0);
		expect(controller.usbBurst?.kind).toBe('unplug');
	});
});
