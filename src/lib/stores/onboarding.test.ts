import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { ONBOARDING_STEP_KEY, ONBOARDING_STORAGE_KEY, OnboardingStore } from './onboarding.svelte';

const off = { usbConnected: false, cable1Connected: false, cable2Connected: false };
const powered = { ...off, usbConnected: true };
const lightSensorConnected = { ...powered, cable1Connected: true };
const assembled = { ...lightSensorConnected, cable2Connected: true };

function reading(roomLux: number, thresholdLux = 80, sensorLux = roomLux) {
	return {
		roomLux,
		sensorLux,
		thresholdLux,
		ledHex: sensorLux < thresholdLux ? '#6c63ff' : '#10d694',
	};
}

function startLightExperiment() {
	const store = new OnboardingStore();
	store.begin();
	store.advance(powered);
	store.advance(lightSensorConnected);
	return store;
}

const originalWindowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');

describe('OnboardingStore', () => {
	let storage: Map<string, string>;

	beforeEach(() => {
		storage = new Map();
		Object.defineProperty(globalThis, 'window', {
			value: { localStorage: {
				getItem: (key: string) => storage.get(key) ?? null,
				setItem: (key: string, value: string) => storage.set(key, value),
				removeItem: (key: string) => storage.delete(key),
			} },
			configurable: true,
			writable: true,
		});
	});

	afterEach(() => {
		if (originalWindowDescriptor) Object.defineProperty(globalThis, 'window', originalWindowDescriptor);
		else Reflect.deleteProperty(globalThis, 'window');
	});

	test('requires the activity and an explicit Continue at each checkpoint', () => {
		const store = new OnboardingStore();
		store.load();
		expect(store.started).toBe(false);
		store.advance(assembled);
		expect(store.step).toBe('power_usb');

		store.begin();
		store.advance(off);
		expect(store.step).toBe('power_usb');
		expect(store.canContinue(powered)).toBe(true);
		expect(storage.get(ONBOARDING_STEP_KEY)).toBe('power_usb');

		store.advance(powered);
		expect(store.step).toBe('connect_bh1750');
		store.advance(powered);
		expect(store.step).toBe('connect_bh1750');
		store.advance(assembled);
		expect(store.step).toBe('try_light');

		store.advance(assembled);
		expect(store.step).toBe('try_light');
		store.observeLight(reading(640));
		store.observeLight(reading(25));
		store.advance(assembled);
		expect(store.step).toBe('connect_bme280');
		store.advance(lightSensorConnected);
		expect(store.step).toBe('connect_bme280');

		store.advance(assembled);
		expect(store.step).toBe('explore');
		expect(store.completed).toBe(false);
		store.advance(lightSensorConnected);
		expect(store.completed).toBe(false);
		store.advance(assembled);
		expect(store.completed).toBe(true);
		expect(storage.get(ONBOARDING_STORAGE_KEY)).toBe('1');
		expect(storage.has(ONBOARDING_STEP_KEY)).toBe(false);
	});

	test('resumes saved steps and retains legacy completion', () => {
		const original = startLightExperiment();
		expect(storage.get(ONBOARDING_STEP_KEY)).toBe(original.step);

		const resumed = new OnboardingStore();
		resumed.load();
		resumed.begin();
		expect(resumed.started).toBe(true);
		expect(resumed.step).toBe('try_light');
		expect(resumed.completed).toBe(false);

		storage.set(ONBOARDING_STORAGE_KEY, '1');
		const legacy = new OnboardingStore();
		legacy.load();
		legacy.begin();
		expect(legacy.completed).toBe(true);
		expect(legacy.started).toBe(false);
		legacy.restart();
		expect(legacy.completed).toBe(false);
		expect(legacy.step).toBe('power_usb');
		expect(storage.has(ONBOARDING_STORAGE_KEY)).toBe(false);
	});

	test('ignores a saved step that is no longer available', () => {
		storage.set(ONBOARDING_STEP_KEY, 'removed-step');
		const store = new OnboardingStore();
		store.load();
		expect(store.started).toBe(false);
		expect(store.step).toBe('power_usb');
	});

	test('restarting clears live light experiment evidence', () => {
		const store = startLightExperiment();
		store.observeLight(reading(640));
		store.observeLight(reading(25));
		expect(store.lightTested).toBe(true);
		store.restart();
		expect(store.lightTested).toBe(false);
		expect(store.lastLightReading).toBeNull();
		expect(store.previousLightReading).toBeNull();
		expect(store.activePopup).toBeNull();
	});

	test('ignores brightness changes made away from Learn and keeps a successful trial on return', () => {
		const store = startLightExperiment();
		store.observeLight(reading(640));
		store.pauseLightExperiment();
		store.observeLight(reading(25));
		expect(store.lightTested).toBe(false);
		store.observeLight(reading(640));
		expect(store.lightTested).toBe(true);
		store.pauseLightExperiment();
		expect(store.lightTested).toBe(false);
		store.observeLight(reading(640));
		expect(store.lightTested).toBe(true);
	});

	test('repeating the current preset or varying readings at unchanged room brightness does not count', () => {
		const store = startLightExperiment();
		store.observeLight(reading(640, 640));
		store.observeLight(reading(640, 640));
		store.observeLight(reading(640, 640, 639));
		expect(store.previousLightReading).toBeNull();
		expect(store.lightTested).toBe(false);
	});

	test.each([[640, 25], [25, 640]])('records a crossing from %i lux to %i lux', (before, after) => {
		const store = startLightExperiment();
		store.observeLight(reading(before));
		store.observeLight(reading(after));
		store.observeLight(reading(after));
		expect(store.lightTested).toBe(true);
		expect(store.previousLightReading).toEqual(reading(before));
		expect(store.lastLightReading).toEqual(reading(after));
	});

	test('uses measured lux and clears progress when the configured threshold changes', () => {
		const store = startLightExperiment();
		store.observeLight(reading(499, 500, 499.2));
		store.observeLight(reading(499.9, 500, 500));
		expect(store.lightTested).toBe(true);

		store.observeLight(reading(640, 700));
		expect(store.lightTested).toBe(false);
		expect(store.previousLightReading).toBeNull();
		store.observeLight(reading(700, 700));
		expect(store.lightTested).toBe(true);
	});

	test('requires a changed LED and a valid current reading to continue', () => {
		const store = startLightExperiment();
		store.observeLight(reading(640));
		store.observeLight({ ...reading(25), ledHex: '#10d694' });
		expect(store.lightTested).toBe(false);
		store.observeLight(reading(640));
		store.observeLight(reading(25));
		expect(store.lightTested).toBe(true);
		store.observeLight(null);
		store.advance(assembled);
		expect(store.step).toBe('try_light');
	});

	test('skipping the light experiment moves to the weather sensor without completing the lesson', () => {
		const store = startLightExperiment();
		store.skipLightExperiment();
		expect(store.step).toBe('connect_bme280');
		expect(store.completed).toBe(false);
		expect(storage.has(ONBOARDING_STORAGE_KEY)).toBe(false);
	});
});
