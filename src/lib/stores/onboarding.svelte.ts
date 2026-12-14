import { ONBOARDING_STEPS, type OnboardingStepId, type OnboardingStepMeta } from '$lib/data/onboardingSteps';
import type { LightExperimentReading } from '$lib/sim/types';

export type SensorPopupId = 'bh1750' | 'bme280';

export const ONBOARDING_STORAGE_KEY = 'ziggolo:onboarding-done';

export interface OnboardingEngineTarget {
	enterGuidedInitialState(): void;
	powerAndConnectAll(): void;
}

export interface HardwareSyncSnapshot {
	usbConnected: boolean;
	cable1Connected: boolean;
	cable2Connected: boolean;
}

function readStorageCompleted(): boolean {
	if (typeof window === 'undefined') return false;
	try {
		return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) === '1';
	} catch {
		return false;
	}
}

function writeStorageCompleted(done: boolean): void {
	if (typeof window === 'undefined') return;
	try {
		if (done) {
			window.localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
		} else {
			window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
		}
	} catch {
		// ignore storage errors
	}
}

export class OnboardingStore {
	public isActive = $state(false);
	public completed = $state(false);
	public step = $state<OnboardingStepId>('power_usb');
	public activePopup = $state<SensorPopupId | null>(null);
	public lastLightReading = $state.raw<LightExperimentReading | null>(null);
	public previousLightReading = $state.raw<LightExperimentReading | null>(null);
	private hasLightCrossing = $state(false);
	private hasCurrentLightReading = $state(false);
	public lightTested = $derived(this.hasLightCrossing && this.hasCurrentLightReading);

	private shownPopups = new Set<SensorPopupId>();
	private lastUsb = false;
	private lastCable1 = false;
	private lastCable2 = false;

	public get stepIndex(): number {
		return ONBOARDING_STEPS.findIndex((s) => s.id === this.step);
	}

	public get currentMeta(): OnboardingStepMeta {
		return ONBOARDING_STEPS[this.stepIndex] ?? ONBOARDING_STEPS[0];
	}

	public get suppressAssemblyFaults(): boolean {
		return this.isActive && this.step !== 'explore';
	}

	public init(eng: OnboardingEngineTarget): boolean {
		const alreadyDone = readStorageCompleted();
		this.completed = alreadyDone;
		if (alreadyDone) {
			this.isActive = false;
			return false;
		}
		this.startGuidedSession(eng);
		return true;
	}

	public restart(eng: OnboardingEngineTarget): void {
		writeStorageCompleted(false);
		this.completed = false;
		this.startGuidedSession(eng);
	}

	private startGuidedSession(eng: OnboardingEngineTarget): void {
		eng.enterGuidedInitialState();
		this.isActive = true;
		this.step = 'power_usb';
		this.activePopup = null;
		this.resetLightExperiment();
		this.shownPopups.clear();
		this.lastUsb = false;
		this.lastCable1 = false;
		this.lastCable2 = false;
	}

	public syncHardwareState(snapshot: HardwareSyncSnapshot): void {
		this.lastUsb = snapshot.usbConnected;
		this.lastCable1 = snapshot.cable1Connected;
		this.lastCable2 = snapshot.cable2Connected;

		if (!this.isActive) return;

		if (this.step === 'power_usb' && snapshot.usbConnected) {
			this.step = 'connect_bh1750';
		}

		if (this.step === 'connect_bh1750' && snapshot.usbConnected && snapshot.cable1Connected) {
			if (!this.shownPopups.has('bh1750')) {
				this.shownPopups.add('bh1750');
				this.activePopup = 'bh1750';
			} else if (this.activePopup === null) {
				this.step = 'try_light';
			}
			return;
		}

		if (
			this.step === 'connect_bme280' &&
			snapshot.usbConnected &&
			snapshot.cable1Connected &&
			snapshot.cable2Connected
		) {
			if (!this.shownPopups.has('bme280')) {
				this.shownPopups.add('bme280');
				this.activePopup = 'bme280';
			} else if (this.activePopup === null) {
				this.step = 'explore';
			}
		}
	}

	public resetLightExperiment(): void {
		this.lastLightReading = null;
		this.previousLightReading = null;
		this.hasLightCrossing = false;
		this.hasCurrentLightReading = false;
	}

	public observeLight(reading: LightExperimentReading | null): void {
		if (!this.isActive || this.step !== 'try_light') return;
		this.hasCurrentLightReading = reading !== null;
		if (!reading) return;

		const last = this.lastLightReading;
		if (last && last.thresholdLux !== reading.thresholdLux) {
			this.resetLightExperiment();
			this.hasCurrentLightReading = true;
		} else if (last && last.roomLux !== reading.roomLux) {
			this.previousLightReading = last;
			const threshold = reading.thresholdLux;
			const crossed = (last.sensorLux < threshold) !== (reading.sensorLux < threshold);
			if (crossed && last.ledHex !== reading.ledHex) this.hasLightCrossing = true;
		}
		this.lastLightReading = reading;
	}

	public advanceFromLightTest(): void {
		if (this.lightTested) this.leaveLightStep();
	}

	public skipLightExperiment(): void {
		this.leaveLightStep();
	}

	private leaveLightStep(): void {
		if (!this.isActive || this.step !== 'try_light') return;
		this.step = 'connect_bme280';
		if (this.lastUsb && this.lastCable1 && this.lastCable2) {
			if (!this.shownPopups.has('bme280')) {
				this.shownPopups.add('bme280');
				this.activePopup = 'bme280';
			} else {
				this.step = 'explore';
			}
		}
	}

	public dismissPopup(): void {
		const closed = this.activePopup;
		this.activePopup = null;
		if (!this.isActive) return;

		if (closed === 'bh1750' && this.step === 'connect_bh1750') {
			this.step = 'try_light';
		} else if (closed === 'bme280' && this.step === 'connect_bme280') {
			this.step = 'explore';
		}
	}

	public skipAndPowerAll(eng: OnboardingEngineTarget): void {
		eng.powerAndConnectAll();
		this.activePopup = null;
		this.isActive = false;
		this.completed = true;
		writeStorageCompleted(true);
	}

	public finish(): void {
		this.activePopup = null;
		this.isActive = false;
		this.completed = true;
		writeStorageCompleted(true);
	}
}

export const onboarding = new OnboardingStore();
