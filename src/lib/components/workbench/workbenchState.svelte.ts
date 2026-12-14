import { Spring } from 'svelte/motion';
import type { AnchorRect, WorkbenchHoverId } from '$lib/components/HardwareHoverCard.svelte';
import { buildCableGeometry, type CableBurst } from './cableGeometry';

export interface WorkbenchSource {
	cable1Connected: boolean;
	cable2Connected: boolean;
	bootselPressed: boolean;
	bootloaderMode: boolean;
	resetSeq: number;
	running: boolean;
	lastI2CPulseAt: number;
}

export class WorkbenchController {
	public busFlashing = $state(false);
	public cable1Burst = $state<CableBurst | null>(null);
	public cable2Burst = $state<CableBurst | null>(null);
	public bootselRipple = $state<{ key: number; pressed: boolean } | null>(null);
	public resetBurst = $state<{ key: number; bootloader: boolean } | null>(null);
	public runBurst = $state<{ key: number; running: boolean } | null>(null);

	public hoveredId = $state<WorkbenchHoverId | null>(null);
	public hoverAnchor = $state<AnchorRect | null>(null);

	public readonly cable1Spring: Spring<number>;
	public readonly cable2Spring: Spring<number>;
	public readonly bootselSpring: Spring<number>;
	public readonly resetSpring: Spring<number>;
	public readonly runSpring: Spring<number>;
	public readonly pausedBadgeSpring: Spring<number>;

	private burstSeq = 0;
	private prevCable1: boolean;
	private prevCable2: boolean;
	private prevBootsel: boolean;
	private prevResetSeq: number;
	private prevRunning: boolean;

	private timers = new Map<string, ReturnType<typeof setTimeout>>();

	constructor(initial: WorkbenchSource) {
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
		this.pausedBadgeSpring = new Spring(!initial.running && !initial.bootloaderMode ? 1 : 0, {
			stiffness: 0.24,
			damping: 0.62,
		});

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

	public syncCable1(connected: boolean): void {
		if (connected === this.prevCable1) return;
		this.prevCable1 = connected;
		this.cable1Spring.stiffness = connected ? 0.24 : 0.13;
		this.cable1Spring.damping = connected ? 0.76 : 0.38;
		this.cable1Spring.target = connected ? 1 : 0;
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
		this.cable2Spring.target = connected ? 1 : 0;
		this.cable2Burst = { key: ++this.burstSeq, kind: connected ? 'plug' : 'unplug' };
		this.schedule('cable2Burst', () => {
			this.cable2Burst = null;
		}, 520);
	}

	public syncBootsel(pressed: boolean): void {
		if (pressed === this.prevBootsel) return;
		this.prevBootsel = pressed;
		this.bootselSpring.target = pressed ? 1 : 0;
		this.bootselRipple = { key: ++this.burstSeq, pressed };
		this.schedule('bootselRipple', () => {
			this.bootselRipple = null;
		}, 460);
	}

	public syncReset(seq: number, isBootloader: boolean): void {
		if (seq === this.prevResetSeq) return;
		this.prevResetSeq = seq;
		this.resetSpring.target = 1;
		this.schedule('resetRelease', () => {
			this.resetSpring.target = 0;
		}, 135);
		this.resetBurst = { key: ++this.burstSeq, bootloader: isBootloader };
		this.schedule('resetBurst', () => {
			this.resetBurst = null;
		}, 680);
	}

	public syncRunState(isRunning: boolean, isBootloader: boolean): void {
		this.runSpring.target = isRunning ? 1 : 0;
		this.pausedBadgeSpring.target = !isRunning && !isBootloader ? 1 : 0;
		if (isRunning === this.prevRunning) return;
		this.prevRunning = isRunning;
		if (!isBootloader) {
			this.runBurst = { key: ++this.burstSeq, running: isRunning };
			this.schedule('runBurst', () => {
				this.runBurst = null;
			}, 760);
		}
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
