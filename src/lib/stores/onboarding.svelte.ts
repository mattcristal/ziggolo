import { ONBOARDING_STEPS, type OnboardingStepId, type OnboardingStepMeta } from '$lib/data/onboardingSteps';

export type SensorPopupId = 'bh1750' | 'bme280';

export const ONBOARDING_STORAGE_KEY = 'ziggolo:onboarding-done';

export interface OnboardingEngineTarget {
	enterGuidedInitialState(): void;
	powerAndConnectAll(): void;
	usbConnected: boolean;
	cable1Connected: boolean;
	cable2Connected: boolean;
	env: { lux: number };
}

export interface HardwareSyncSnapshot {
	usbConnected: boolean;
	cable1Connected: boolean;
	cable2Connected: boolean;
	lux: number;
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
	public lightTested = $state(false);

	private shownPopups = new Set<SensorPopupId>();
	private lightBaselineLux = 640;
	private lastLux = 640;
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
		this.startGuidedSession(eng, false);
		return true;
	}

	public restart(eng: OnboardingEngineTarget): void {
		writeStorageCompleted(false);
		this.completed = false;
		this.startGuidedSession(eng, true);
	}

	private startGuidedSession(eng: OnboardingEngineTarget, _isReplay: boolean): void {
		eng.enterGuidedInitialState();
		this.isActive = true;
		this.step = 'power_usb';
		this.activePopup = null;
		this.lightTested = false;
		this.shownPopups.clear();
		this.lightBaselineLux = eng.env.lux;
		this.lastLux = eng.env.lux;
		this.lastUsb = false;
		this.lastCable1 = false;
		this.lastCable2 = false;
	}

	public syncHardwareState(snapshot: HardwareSyncSnapshot): void {
		this.lastLux = snapshot.lux;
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
				this.enterLightStep(snapshot.lux);
			}
			return;
		}

		if (this.step === 'try_light') {
			const luxDelta = Math.abs(snapshot.lux - this.lightBaselineLux);
			if (luxDelta >= 30 || (snapshot.lux < 80 && this.lightBaselineLux >= 80)) {
				this.lightTested = true;
			}
			// If user already plugged Cable #2 during light testing, acknowledge BME280 smoothly
			if (snapshot.usbConnected && snapshot.cable1Connected && snapshot.cable2Connected) {
				this.lightTested = true;
				this.step = 'connect_bme280';
				if (!this.shownPopups.has('bme280')) {
					this.shownPopups.add('bme280');
					this.activePopup = 'bme280';
				}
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

	private enterLightStep(currentLux: number): void {
		this.step = 'try_light';
		this.lightBaselineLux = currentLux;
		this.lightTested = false;
	}

	public markLightTested(): void {
		if (this.step === 'try_light') {
			this.lightTested = true;
		}
	}

	public advanceFromLightTest(): void {
		if (this.step !== 'try_light') return;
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
			this.enterLightStep(this.lastLux);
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
