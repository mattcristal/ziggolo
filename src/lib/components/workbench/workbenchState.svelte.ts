import type { OnboardingStepId } from '$lib/data/onboardingSteps';
import { Spring, prefersReducedMotion } from 'svelte/motion';
import type { AnchorRect, WorkbenchHoverId } from '$lib/components/HardwareHoverCard.svelte';
import { buildCableGeometry, type CableBurst } from './cableGeometry';

export interface WorkbenchProps {
	variant?: 'playground' | 'learn' | 'preview';
	guidedStep?: OnboardingStepId;
	setup?: { light: boolean; weather: boolean; highlight: 'kit' | 'first' | 'second' | 'buttons' };
}

export interface WorkbenchSource {
	usbConnected?: boolean;
	cable1Connected: boolean;
	cable2Connected: boolean;
	bootselPressed: boolean;
	bootloaderMode: boolean;
	resetSeq: number;
	running: boolean;
	lastI2CPulseAt: number;
}

export interface UsbCableGeom {
	plugX: number;
	plugY: number;
	rotDeg: number;
	unpluggedAmt: number;
	tipOpacity: number;
	labelY: number;
	cordPath: string;
}

export class WorkbenchController {
	public busFlashing = $state(false);
	public usbBurst = $state<CableBurst | null>(null);
	public cable1Burst = $state<CableBurst | null>(null);
	public cable2Burst = $state<CableBurst | null>(null);
	public bootselRipple = $state<{ key: number; pressed: boolean } | null>(null);
	public resetBurst = $state<{ key: number; bootloader: boolean } | null>(null);
	public runBurst = $state<{ key: number; running: boolean } | null>(null);

	public hoveredId = $state<WorkbenchHoverId | null>(null);
	public hoverAnchor = $state<AnchorRect | null>(null);

	public readonly usbSpring: Spring<number>;
	public readonly cable1Spring: Spring<number>;
	public readonly cable2Spring: Spring<number>;
	public readonly bootselSpring: Spring<number>;
	public readonly resetSpring: Spring<number>;
	public readonly runSpring: Spring<number>;
	public readonly pausedBadgeSpring: Spring<number>;

	private burstSeq = 0;
	private prevUsb: boolean;
	private prevCable1: boolean;
	private prevCable2: boolean;
	private prevBootsel: boolean;
	private prevResetSeq: number;
	private prevRunning: boolean;

	private timers = new Map<string, ReturnType<typeof setTimeout>>();

	constructor(initial: WorkbenchSource) {
		const initialUsb = initial.usbConnected ?? true;
		this.usbSpring = new Spring(initialUsb ? 1 : 0, {
			stiffness: 0.16,
			damping: 0.48,
		});
		this.cable1Spring = new Spring(initial.cable1Connected ? 1 : 0, {
			stiffness: 0.14,
			damping: 0.42,
		});
		this.cable2Spring = new Spring(initial.cable2Connected ? 1 : 0, {
			stiffness: 0.14,
			damping: 0.42,
		});
		this.bootselSpring = new Spring(initial.bootselPressed ? 1 : 0, {
			stiffness: 0.34,
			damping: 0.58,
		});
		this.resetSpring = new Spring(0, { stiffness: 0.42, damping: 0.52 });
		this.runSpring = new Spring(initial.running ? 1 : 0, { stiffness: 0.16, damping: 0.65 });
		this.pausedBadgeSpring = new Spring(
			initialUsb && !initial.running && !initial.bootloaderMode ? 1 : 0,
			{
				stiffness: 0.24,
				damping: 0.62,
			}
		);

		this.prevUsb = initialUsb;
		this.prevCable1 = initial.cable1Connected;
		this.prevCable2 = initial.cable2Connected;
		this.prevBootsel = initial.bootselPressed;
		this.prevResetSeq = initial.resetSeq;
		this.prevRunning = initial.running;
	}

	private schedule(key: string, fn: () => void, ms: number): void {
		const existing = this.timers.get(key);
		if (existing) clearTimeout(existing);
		this.timers.set(
			key,
			setTimeout(() => {
				this.timers.delete(key);
				fn();
			}, ms)
		);
	}

	private cancel(key: string): void {
		const existing = this.timers.get(key);
		if (existing) {
			clearTimeout(existing);
			this.timers.delete(key);
		}
	}

	public onBusPulse(pulseKey: number): void {
		if (pulseKey <= 0) return;
		this.busFlashing = true;
		this.schedule('flash', () => {
			this.busFlashing = false;
		}, 220);
	}

	public syncUsb(connected: boolean): void {
		if (connected === this.prevUsb) return;
		this.prevUsb = connected;
		this.usbSpring.stiffness = connected ? 0.24 : 0.14;
		this.usbSpring.damping = connected ? 0.76 : 0.42;
		void this.usbSpring.set(connected ? 1 : 0, { instant: prefersReducedMotion.current });
		this.usbBurst = { key: ++this.burstSeq, kind: connected ? 'plug' : 'unplug' };
		this.schedule('usbBurst', () => {
			this.usbBurst = null;
		}, 520);
	}

	public syncCable1(connected: boolean): void {
		if (connected === this.prevCable1) return;
		this.prevCable1 = connected;
		this.cable1Spring.stiffness = connected ? 0.24 : 0.13;
		this.cable1Spring.damping = connected ? 0.76 : 0.38;
		void this.cable1Spring.set(connected ? 1 : 0, { instant: prefersReducedMotion.current });
		this.cable1Burst = { key: ++this.burstSeq, kind: connected ? 'plug' : 'unplug' };
		this.schedule('cable1Burst', () => {
			this.cable1Burst = null;
		}, 520);
	}

	public syncCable2(connected: boolean): void {
		if (connected === this.prevCable2) return;
		this.prevCable2 = connected;
		this.cable2Spring.stiffness = connected ? 0.24 : 0.13;
		this.cable2Spring.damping = connected ? 0.76 : 0.38;
		void this.cable2Spring.set(connected ? 1 : 0, { instant: prefersReducedMotion.current });
		this.cable2Burst = { key: ++this.burstSeq, kind: connected ? 'plug' : 'unplug' };
		this.schedule('cable2Burst', () => {
			this.cable2Burst = null;
		}, 520);
	}

	public syncBootsel(pressed: boolean): void {
		if (pressed === this.prevBootsel) return;
		this.prevBootsel = pressed;
		void this.bootselSpring.set(pressed ? 1 : 0, { instant: prefersReducedMotion.current });
		this.bootselRipple = { key: ++this.burstSeq, pressed };
		this.schedule('bootselRipple', () => {
			this.bootselRipple = null;
		}, 460);
	}

	public syncReset(seq: number, isBootloader: boolean): void {
		if (seq === this.prevResetSeq) return;
		this.prevResetSeq = seq;
		void this.resetSpring.set(1, { instant: prefersReducedMotion.current });
		this.schedule('resetRelease', () => {
			void this.resetSpring.set(0, { instant: prefersReducedMotion.current });
		}, 135);
		this.resetBurst = { key: ++this.burstSeq, bootloader: isBootloader };
		this.schedule('resetBurst', () => {
			this.resetBurst = null;
		}, 680);
	}

	public syncRunState(isRunning: boolean, isBootloader: boolean, isUsbPowered = true): void {
		void this.runSpring.set(isRunning ? 1 : 0, { instant: prefersReducedMotion.current });
		void this.pausedBadgeSpring.set(isUsbPowered && !isRunning && !isBootloader ? 1 : 0, { instant: prefersReducedMotion.current });
		if (isRunning === this.prevRunning) return;
		this.prevRunning = isRunning;
		if (!isBootloader && isUsbPowered) {
			this.runBurst = { key: ++this.burstSeq, running: isRunning };
			this.schedule('runBurst', () => {
				this.runBurst = null;
			}, 760);
		}
	}

	public get usbGeom(): UsbCableGeom {
		const u = 1 - this.usbSpring.current;
		const uPos = Math.max(0, u);
		const plugSeatedX = -6;
		const yMid = 145;
		const plugX = plugSeatedX - 24 * Math.min(1.12, uPos * 1.12);
		const plugY = yMid + 28 * uPos;
		const rotDeg = 16 * u;

		const rad = (rotDeg * Math.PI) / 180;
		const cos = Math.cos(rad);
		const sin = Math.sin(rad);
		const rearX = plugX - 20 * cos;
		const rearY = plugY - 20 * sin;

		const startX = -96;
		const startY = yMid + 4 * uPos;
		const c1x = startX + 26;
		const c1y = startY + 12 * uPos;
		const c2x = rearX - 20 * cos;
		const c2y = rearY - 20 * sin;

		return {
			plugX,
			plugY,
			rotDeg,
			unpluggedAmt: Math.min(1, uPos),
			tipOpacity: Math.min(1, Math.max(0, (uPos - 0.04) / 0.22)),
			labelY: 184 + Math.min(1.06, uPos) * 32,
			cordPath: `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${rearX.toFixed(1)} ${rearY.toFixed(1)}`,
		};
	}

	public get cable1Geom() {
		return buildCableGeometry(372, 462, 127.5, this.cable1Spring.current, 26, 42, 28);
	}

	public get cable2Geom() {
		return buildCableGeometry(614, 686, 127.5, this.cable2Spring.current, 20, 42, 26);
	}

	public get bootselDepth(): number {
		return Math.max(0, Math.min(1.15, this.bootselSpring.current));
	}

	public get resetDepth(): number {
		return Math.max(0, Math.min(1.15, this.resetSpring.current));
	}

	public get pausedBadgeVal(): number {
		return Math.max(0, Math.min(1.12, this.pausedBadgeSpring.current));
	}

	public get pausedDimOpacity(): number {
		return (1 - Math.max(0, Math.min(1, this.runSpring.current))) * 0.22;
	}

	private static toAnchorRect(el: Element): AnchorRect {
		const r = el.getBoundingClientRect();
		return {
			left: r.left,
			top: r.top,
			right: r.right,
			bottom: r.bottom,
			width: r.width,
			height: r.height,
		};
	}

	public clearHover(): void {
		this.cancel('hoverOpen');
		this.cancel('hoverClose');
		this.hoveredId = null;
		this.hoverAnchor = null;
	}

	public showHover(id: WorkbenchHoverId, el: Element, isDialogOpen: boolean, immediate = false): void {
		if (isDialogOpen) return;
		this.cancel('hoverOpen');
		this.cancel('hoverClose');
		const rect = WorkbenchController.toAnchorRect(el);
		if (immediate || this.hoveredId !== null) {
			this.hoveredId = id;
			this.hoverAnchor = rect;
		} else {
			this.schedule('hoverOpen', () => {
				this.hoveredId = id;
				this.hoverAnchor = WorkbenchController.toAnchorRect(el);
			}, 70);
		}
	}

	public scheduleHideHover(id: WorkbenchHoverId): void {
		this.cancel('hoverOpen');
		this.schedule('hoverClose', () => {
			if (this.hoveredId === id) {
				this.hoveredId = null;
				this.hoverAnchor = null;
			}
		}, 90);
	}

	public destroy(): void {
		for (const t of this.timers.values()) {
			clearTimeout(t);
		}
		this.timers.clear();
	}
}
