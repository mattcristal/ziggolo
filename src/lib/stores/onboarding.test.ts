import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
	ONBOARDING_STORAGE_KEY,
	OnboardingStore,
	type OnboardingEngineTarget,
} from './onboarding.svelte';

function createFakeStorage() {
	const map = new Map<string, string>();
	return {
		getItem: (k: string) => map.get(k) ?? null,
		setItem: (k: string, v: string) => {
			map.set(k, v);
		},
		removeItem: (k: string) => {
			map.delete(k);
		},
		clear: () => map.clear(),
	};
}

function createFakeEngine(): OnboardingEngineTarget & {
	guidedResetCount: number;
	powerAllCount: number;
} {
	const eng = {
		usbConnected: true,
		cable1Connected: true,
		cable2Connected: true,
		env: { lux: 640 },
		guidedResetCount: 0,
		powerAllCount: 0,
		enterGuidedInitialState() {
			this.guidedResetCount += 1;
			this.usbConnected = false;
			this.cable1Connected = false;
			this.cable2Connected = false;
		},
		powerAndConnectAll() {
			this.powerAllCount += 1;
			this.usbConnected = true;
			this.cable1Connected = true;
			this.cable2Connected = true;
		},
	};
	return eng;
}

const originalWindowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');

describe('OnboardingStore', () => {
	let storage: ReturnType<typeof createFakeStorage>;

	beforeEach(() => {
		storage = createFakeStorage();
		Object.defineProperty(globalThis, 'window', {
			value: { localStorage: storage },
			configurable: true,
			writable: true,
		});
	});

	afterEach(() => {
		if (originalWindowDescriptor) {
			Object.defineProperty(globalThis, 'window', originalWindowDescriptor);
		} else {
			Reflect.deleteProperty(globalThis, 'window');
		}
	});

	test('starts powered-off guided session on first visit and walks through all 5 steps', () => {
		const store = new OnboardingStore();
		const eng = createFakeEngine();

		const started = store.init(eng);
		expect(started).toBe(true);
		expect(eng.guidedResetCount).toBe(1);
		expect(store.isActive).toBe(true);
		expect(store.step).toBe('power_usb');
		expect(store.suppressAssemblyFaults).toBe(true);
		expect(store.activePopup).toBeNull();

		// Step 1 -> Step 2 when USB power is plugged in
		eng.usbConnected = true;
		store.syncHardwareState({
			usbConnected: true,
			cable1Connected: false,
			cable2Connected: false,
			lux: 640,
		});
		expect(store.step).toBe('connect_bh1750');
		expect(store.activePopup).toBeNull();

		// Step 2 -> BH1750 popup when Cable #1 is connected
		eng.cable1Connected = true;
		store.syncHardwareState({
			usbConnected: true,
			cable1Connected: true,
			cable2Connected: false,
			lux: 640,
		});
		expect(store.activePopup).toBe('bh1750');
		expect(store.step).toBe('connect_bh1750');

		// Dismissing BH1750 popup advances to Step 3 (try_light)
		store.dismissPopup();
		expect(store.activePopup).toBeNull();
		expect(store.step).toBe('try_light');
		expect(store.lightTested).toBe(false);

		// Changing lux triggers lightTested
		store.syncHardwareState({
			usbConnected: true,
			cable1Connected: true,
			cable2Connected: false,
			lux: 25,
		});
		expect(store.lightTested).toBe(true);

		// Advancing from Step 3 moves to Step 4 (connect_bme280)
		store.advanceFromLightTest();
		expect(store.step).toBe('connect_bme280');
		expect(store.activePopup).toBeNull();

		// Step 4 -> BME280 popup when Cable #2 is connected
		eng.cable2Connected = true;
		store.syncHardwareState({
			usbConnected: true,
			cable1Connected: true,
			cable2Connected: true,
			lux: 25,
		});
		expect(store.activePopup).toBe('bme280');
		expect(store.step).toBe('connect_bme280');

		// Dismissing BME280 popup advances to Step 5 (explore)
		store.dismissPopup();
		expect(store.activePopup).toBeNull();
		expect(store.step).toBe('explore');
		expect(store.suppressAssemblyFaults).toBe(false);

		// Replugging sensors later does not re-open popups
		store.syncHardwareState({
			usbConnected: true,
			cable1Connected: true,
			cable2Connected: true,
			lux: 25,
		});
		expect(store.activePopup).toBeNull();

		// Finishing persists completion to localStorage
		store.finish();
		expect(store.isActive).toBe(false);
		expect(store.completed).toBe(true);
		expect(storage.getItem(ONBOARDING_STORAGE_KEY)).toBe('1');
	});

	test('stays inactive on returning visits once completed and supports restart()', () => {
		storage.setItem(ONBOARDING_STORAGE_KEY, '1');
		const store = new OnboardingStore();
		const eng = createFakeEngine();

		const started = store.init(eng);
		expect(started).toBe(false);
		expect(store.isActive).toBe(false);
		expect(store.completed).toBe(true);
		expect(eng.guidedResetCount).toBe(0);

		// Restart setup powers everything down and restarts from Step 1
		store.restart(eng);
		expect(eng.guidedResetCount).toBe(1);
		expect(store.isActive).toBe(true);
		expect(store.completed).toBe(false);
		expect(store.step).toBe('power_usb');
		expect(storage.getItem(ONBOARDING_STORAGE_KEY)).toBeNull();
	});

	test('skipAndPowerAll() powers on everything and marks onboarding completed', () => {
		const store = new OnboardingStore();
		const eng = createFakeEngine();

		store.init(eng);
		expect(eng.usbConnected).toBe(false);

		store.skipAndPowerAll(eng);
		expect(eng.powerAllCount).toBe(1);
		expect(eng.usbConnected).toBe(true);
		expect(eng.cable1Connected).toBe(true);
		expect(eng.cable2Connected).toBe(true);
		expect(store.isActive).toBe(false);
		expect(store.completed).toBe(true);
		expect(storage.getItem(ONBOARDING_STORAGE_KEY)).toBe('1');
	});

	test('restarting during the light experiment starts a fresh guide', () => {
		const store = new OnboardingStore();
		const eng = createFakeEngine();
		const lightSensorConnected = {
			usbConnected: true,
			cable1Connected: true,
			cable2Connected: false,
			lux: 640,
		};

		store.init(eng);
		store.syncHardwareState(lightSensorConnected);
		store.dismissPopup();
		store.markLightTested();
		expect(store.currentMeta.number).toBe(3);
		expect(store.lightTested).toBe(true);

		store.restart(eng);
		expect(store.currentMeta.number).toBe(1);
		expect(store.lightTested).toBe(false);
		expect(store.activePopup).toBeNull();
		expect(eng.usbConnected).toBe(false);
		expect(eng.cable1Connected).toBe(false);

		store.syncHardwareState(lightSensorConnected);
		expect(store.activePopup).toBe('bh1750');
	});

	test('handles connecting Cable #1 before plugging USB power smoothly', () => {
		const store = new OnboardingStore();
		const eng = createFakeEngine();
		store.init(eng);

		// Plug Cable #1 while board still has no USB power -> stays on Step 1
		store.syncHardwareState({
			usbConnected: false,
			cable1Connected: true,
			cable2Connected: false,
			lux: 640,
		});
		expect(store.step).toBe('power_usb');
		expect(store.activePopup).toBeNull();

		// Plug USB power -> BH1750 is powered immediately and shows its info popup
		store.syncHardwareState({
			usbConnected: true,
			cable1Connected: true,
			cable2Connected: false,
			lux: 640,
		});
		expect(store.step).toBe('connect_bh1750');
		expect(store.activePopup).toBe('bh1750');
	});
});
