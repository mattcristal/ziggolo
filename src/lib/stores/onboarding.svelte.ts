import { ONBOARDING_STEPS, type OnboardingStepId } from '$lib/data/onboardingSteps';
import type { LightExperimentReading } from '$lib/sim/types';

export type SensorPopupId = 'bh1750' | 'bme280';

export const ONBOARDING_STORAGE_KEY = 'ziggolo:onboarding-done';
export const ONBOARDING_STEP_KEY = 'ziggolo:onboarding-step';

export interface HardwareSyncSnapshot {
	usbConnected: boolean;
	cable1Connected: boolean;
	cable2Connected: boolean;
}

export class OnboardingStore {
	public started = $state(false);
	public completed = $state(false);
	public step = $state<OnboardingStepId>('power_usb');
	public activePopup = $state<SensorPopupId | null>(null);
	public lastLightReading = $state.raw<LightExperimentReading | null>(null);
	public previousLightReading = $state.raw<LightExperimentReading | null>(null);
	private hasLightCrossing = $state(false);
	private hasCurrentLightReading = $state(false);
	private needsLightBaseline = true;
	public lightTested = $derived(this.hasLightCrossing && this.hasCurrentLightReading);

	public get stepIndex(): number {
		return ONBOARDING_STEPS.findIndex((step) => step.id === this.step);
	}

	public get currentMeta() {
		return ONBOARDING_STEPS[this.stepIndex];
	}

	public load(): void {
		try {
			const storage = window.localStorage;
			this.completed = storage.getItem(ONBOARDING_STORAGE_KEY) === '1';
			const savedStep = ONBOARDING_STEPS.find(({ id }) => id === storage.getItem(ONBOARDING_STEP_KEY));
			if (savedStep && !this.completed) {
				this.started = true;
				this.step = savedStep.id;
			}
		} catch {
			// The lesson still works when storage is unavailable.
		}
	}

	public begin(): void {
		if (this.started || this.completed) return;
		this.started = true;
		this.save();
	}

	public restart(): void {
		this.completed = false;
		this.started = true;
		this.step = 'power_usb';
		this.activePopup = null;
		this.resetLightExperiment();
		this.save();
	}

	public canContinue({ usbConnected, cable1Connected, cable2Connected }: HardwareSyncSnapshot): boolean {
		switch (this.step) {
			case 'power_usb': return usbConnected;
			case 'connect_bh1750': return usbConnected && cable1Connected;
			case 'try_light': return usbConnected && cable1Connected && this.lightTested;
			case 'connect_bme280':
			case 'explore': return usbConnected && cable1Connected && cable2Connected;
		}
	}

	public advance(hardware: HardwareSyncSnapshot): void {
		if (!this.started || this.completed || !this.canContinue(hardware)) return;
		const next = ONBOARDING_STEPS[this.stepIndex + 1];
		if (next) this.step = next.id;
		else this.completed = true;
		this.save();
	}

	public skipLightExperiment(): void {
		if (!this.started || this.completed || this.step !== 'try_light') return;
		this.step = 'connect_bme280';
		this.save();
	}

	private save(): void {
		try {
			const storage = window.localStorage;
			if (this.completed) {
				storage.setItem(ONBOARDING_STORAGE_KEY, '1');
				storage.removeItem(ONBOARDING_STEP_KEY);
			} else {
				storage.setItem(ONBOARDING_STEP_KEY, this.step);
				storage.removeItem(ONBOARDING_STORAGE_KEY);
			}
		} catch {
			// The lesson can continue in memory.
		}
	}

	private resetLightExperiment(): void {
		this.lastLightReading = null;
		this.previousLightReading = null;
		this.hasLightCrossing = false;
		this.pauseLightExperiment();
	}

	public pauseLightExperiment(): void {
		this.hasCurrentLightReading = false;
		this.needsLightBaseline = true;
	}

	public observeLight(reading: LightExperimentReading | null): void {
		if (!this.started || this.completed || this.step !== 'try_light') return;
		this.hasCurrentLightReading = reading !== null;
		if (!reading) return;

		const last = this.lastLightReading;
		if (last && last.thresholdLux !== reading.thresholdLux) {
			this.resetLightExperiment();
			this.hasCurrentLightReading = true;
		} else if (last && last.roomLux !== reading.roomLux) {
			this.previousLightReading = this.needsLightBaseline ? null : last;
			const threshold = reading.thresholdLux;
			const crossed = (last.sensorLux < threshold) !== (reading.sensorLux < threshold);
			if (!this.needsLightBaseline && crossed && last.ledHex !== reading.ledHex) this.hasLightCrossing = true;
		}
		this.needsLightBaseline = false;
		this.lastLightReading = reading;
	}
}

export const onboarding = new OnboardingStore();
