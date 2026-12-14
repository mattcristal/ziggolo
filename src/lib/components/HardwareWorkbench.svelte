<script lang="ts">
	import { Spring } from 'svelte/motion';
	import { engine } from '$lib/sim/engine.svelte';
	import { rgbToHex } from '$lib/sim/metrics';
	import { docsDialog } from '$lib/stores/docsDialog.svelte';
	import type { HardwareDocTopicId } from '$lib/data/hardwareDocs';
	import HardwareHoverCard, {
		type AnchorRect,
		type WorkbenchHoverId
	} from '$lib/components/HardwareHoverCard.svelte';
	import FeatherRP2350Svg from './workbench/FeatherRP2350Svg.svelte';
	import BH1750Svg from './workbench/BH1750Svg.svelte';
	import BME280Svg from './workbench/BME280Svg.svelte';
	import StemmaCableSvg from './workbench/StemmaCableSvg.svelte';
	import { buildCableGeometry, type CableBurst } from './workbench/cableGeometry';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import AlertTriangleIcon from '@lucide/svelte/icons/triangle-alert';
	import HardDriveUploadIcon from '@lucide/svelte/icons/hard-drive-upload';
	import ZapIcon from '@lucide/svelte/icons/zap';

	let neoHex = $derived(rgbToHex(engine.neoPixel.r, engine.neoPixel.g, engine.neoPixel.b));
	let pulseKey = $derived(engine.lastI2CPulseAt);
	let luxIntensity = $derived(Math.min(1, Math.log10(Math.max(1, engine.env.lux + 1)) / 4.3));
	let tempHue = $derived(
		Math.max(0, Math.min(220, Math.round(215 - ((engine.env.tempC - 5) / 35) * 215)))
	);

	// Subtle reactive pulse animation state
	let busFlashing = $state(false);
	let flashTimer: ReturnType<typeof setTimeout> | null = null;

	$effect(() => {
		if (pulseKey > 0) {
			busFlashing = true;
			if (flashTimer) clearTimeout(flashTimer);
			flashTimer = setTimeout(() => {
				busFlashing = false;
			}, 220);
		}
	});

	// Spring-physics STEMMA QT cable unplug / plug-in animation
	const cable1Spring = new Spring(engine.cable1Connected ? 1 : 0, {
		stiffness: 0.14,
		damping: 0.42
	});
	const cable2Spring = new Spring(engine.cable2Connected ? 1 : 0, {
		stiffness: 0.14,
		damping: 0.42
	});

	let burstSeq = 0;
	let cable1Burst = $state<CableBurst | null>(null);
	let cable2Burst = $state<CableBurst | null>(null);
	let cable1BurstTimer: ReturnType<typeof setTimeout> | null = null;
	let cable2BurstTimer: ReturnType<typeof setTimeout> | null = null;
	let prevCable1 = engine.cable1Connected;
	let prevCable2 = engine.cable2Connected;

	$effect(() => {
		const connected = engine.cable1Connected;
		if (connected !== prevCable1) {
			prevCable1 = connected;
			cable1Spring.stiffness = connected ? 0.24 : 0.13;
			cable1Spring.damping = connected ? 0.76 : 0.38;
			cable1Spring.target = connected ? 1 : 0;

			cable1Burst = { key: ++burstSeq, kind: connected ? 'plug' : 'unplug' };
			if (cable1BurstTimer) clearTimeout(cable1BurstTimer);
			cable1BurstTimer = setTimeout(() => {
				cable1Burst = null;
			}, 520);
		}
	});

	$effect(() => {
		const connected = engine.cable2Connected;
		if (connected !== prevCable2) {
			prevCable2 = connected;
			cable2Spring.stiffness = connected ? 0.24 : 0.13;
			cable2Spring.damping = connected ? 0.76 : 0.38;
			cable2Spring.target = connected ? 1 : 0;

			cable2Burst = { key: ++burstSeq, kind: connected ? 'plug' : 'unplug' };
			if (cable2BurstTimer) clearTimeout(cable2BurstTimer);
			cable2BurstTimer = setTimeout(() => {
				cable2Burst = null;
			}, 520);
		}
	});

	let cable1Geom = $derived(
		buildCableGeometry(372, 462, 127.5, cable1Spring.current, 26, 42, 28)
	);
	let cable2Geom = $derived(
		buildCableGeometry(614, 686, 127.5, cable2Spring.current, 20, 42, 26)
	);

	// Tactile micro-switch spring animations for BOOTSEL & RESET
	const bootselSpring = new Spring(engine.bootselPressed ? 1 : 0, {
		stiffness: 0.34,
		damping: 0.58
	});
	const resetSpring = new Spring(0, {
		stiffness: 0.42,
		damping: 0.52
	});

	let bootselRipple = $state<{ key: number; pressed: boolean } | null>(null);
	let resetBurst = $state<{ key: number; bootloader: boolean } | null>(null);
	let bootselRippleTimer: ReturnType<typeof setTimeout> | null = null;
	let resetReleaseTimer: ReturnType<typeof setTimeout> | null = null;
	let resetBurstTimer: ReturnType<typeof setTimeout> | null = null;
	let prevBootsel = engine.bootselPressed;
	let prevResetSeq = engine.resetSeq;

	$effect(() => {
		const pressed = engine.bootselPressed;
		if (pressed !== prevBootsel) {
			prevBootsel = pressed;
			bootselSpring.target = pressed ? 1 : 0;
			bootselRipple = { key: ++burstSeq, pressed };
			if (bootselRippleTimer) clearTimeout(bootselRippleTimer);
			bootselRippleTimer = setTimeout(() => {
				bootselRipple = null;
			}, 460);
		}
	});

	$effect(() => {
		const seq = engine.resetSeq;
		if (seq !== prevResetSeq) {
			prevResetSeq = seq;
			const isBoot = engine.bootloaderMode;
			resetSpring.target = 1;
			if (resetReleaseTimer) clearTimeout(resetReleaseTimer);
			resetReleaseTimer = setTimeout(() => {
				resetSpring.target = 0;
			}, 135);

			resetBurst = { key: ++burstSeq, bootloader: isBoot };
			if (resetBurstTimer) clearTimeout(resetBurstTimer);
			resetBurstTimer = setTimeout(() => {
				resetBurst = null;
			}, 680);
		}
	});

	let bootselDepth = $derived(Math.max(0, Math.min(1.15, bootselSpring.current)));
	let resetDepth = $derived(Math.max(0, Math.min(1.15, resetSpring.current)));

	// Smooth Run / Pause silicon clock & bench animation
	const runSpring = new Spring(engine.running ? 1 : 0, {
		stiffness: 0.16,
		damping: 0.65
	});
	const pausedBadgeSpring = new Spring(!engine.running && !engine.bootloaderMode ? 1 : 0, {
		stiffness: 0.24,
		damping: 0.62
	});

	let runBurst = $state<{ key: number; running: boolean } | null>(null);
	let runBurstTimer: ReturnType<typeof setTimeout> | null = null;
	let prevRunning = engine.running;

	$effect(() => {
		const isRunning = engine.running;
		const isBoot = engine.bootloaderMode;
		runSpring.target = isRunning ? 1 : 0;
		pausedBadgeSpring.target = !isRunning && !isBoot ? 1 : 0;

		if (isRunning !== prevRunning) {
			prevRunning = isRunning;
			if (!isBoot) {
				runBurst = { key: ++burstSeq, running: isRunning };
				if (runBurstTimer) clearTimeout(runBurstTimer);
				runBurstTimer = setTimeout(() => {
					runBurst = null;
				}, 760);
			}
		}
	});

	let pausedBadgeVal = $derived(Math.max(0, Math.min(1.12, pausedBadgeSpring.current)));
	let pausedDimOpacity = $derived((1 - Math.max(0, Math.min(1, runSpring.current))) * 0.22);

	// Rich hover preview popup state
	let hoveredId = $state<WorkbenchHoverId | null>(null);
	let hoverAnchor = $state<AnchorRect | null>(null);
	let hoverOpenTimer: ReturnType<typeof setTimeout> | null = null;
	let hoverCloseTimer: ReturnType<typeof setTimeout> | null = null;

	function toAnchorRect(el: Element): AnchorRect {
		const r = el.getBoundingClientRect();
		return {
			left: r.left,
			top: r.top,
			right: r.right,
			bottom: r.bottom,
			width: r.width,
			height: r.height
		};
	}

	function clearHoverTimers() {
		if (hoverOpenTimer) {
			clearTimeout(hoverOpenTimer);
			hoverOpenTimer = null;
		}
		if (hoverCloseTimer) {
			clearTimeout(hoverCloseTimer);
			hoverCloseTimer = null;
		}
	}

	function clearHover() {
		clearHoverTimers();
		hoveredId = null;
		hoverAnchor = null;
	}

	function showHover(id: WorkbenchHoverId, el: Element, immediate = false) {
		if (docsDialog.isOpen) return;
		clearHoverTimers();
		const rect = toAnchorRect(el);
		if (immediate || hoveredId !== null) {
			hoveredId = id;
			hoverAnchor = rect;
		} else {
			hoverOpenTimer = setTimeout(() => {
				if (!docsDialog.isOpen) {
					hoveredId = id;
					hoverAnchor = toAnchorRect(el);
				}
			}, 70);
		}
	}

	function scheduleHideHover(id: WorkbenchHoverId) {
		if (hoverOpenTimer) {
			clearTimeout(hoverOpenTimer);
			hoverOpenTimer = null;
		}
		if (hoverCloseTimer) clearTimeout(hoverCloseTimer);
		hoverCloseTimer = setTimeout(() => {
			if (hoveredId === id) {
				hoveredId = null;
				hoverAnchor = null;
			}
		}, 90);
	}

	function hoverHandlers(id: WorkbenchHoverId) {
		return {
			onpointerenter: (e: PointerEvent) => {
				if (e.pointerType === 'touch') return;
				if (e.currentTarget instanceof Element) {
					showHover(id, e.currentTarget);
				}
			},
			onpointerleave: () => scheduleHideHover(id),
			onfocus: (e: FocusEvent) => {
				if (e.currentTarget instanceof Element) {
					showHover(id, e.currentTarget, true);
				}
			},
			onblur: () => scheduleHideHover(id)
		};
	}

	function openDoc(topic: HardwareDocTopicId) {
		clearHover();
		docsDialog.open(topic);
	}

	$effect(() => {
		if (docsDialog.isOpen) {
			clearHover();
		}
	});

	$effect(() => {
		const onDismiss = () => clearHover();
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') clearHover();
		};
		window.addEventListener('scroll', onDismiss, true);
		window.addEventListener('resize', onDismiss);
		window.addEventListener('keydown', onKeyDown);
		return () => {
			clearHoverTimers();
			if (flashTimer) clearTimeout(flashTimer);
			if (cable1BurstTimer) clearTimeout(cable1BurstTimer);
			if (cable2BurstTimer) clearTimeout(cable2BurstTimer);
			if (bootselRippleTimer) clearTimeout(bootselRippleTimer);
			if (resetReleaseTimer) clearTimeout(resetReleaseTimer);
			if (resetBurstTimer) clearTimeout(resetBurstTimer);
			if (runBurstTimer) clearTimeout(runBurstTimer);
			window.removeEventListener('scroll', onDismiss, true);
			window.removeEventListener('resize', onDismiss);
			window.removeEventListener('keydown', onKeyDown);
		};
	});
</script>

<Card.Root class="gap-0 py-0">
	<Card.Header class="flex flex-row items-center border-b border-border bg-muted/35 px-4 py-3">
		<Card.Title class="text-sm font-semibold">Virtual Hardware Bench</Card.Title>
	</Card.Header>

	{#if engine.bootloaderMode}
		<div class="border-b border-border px-4 py-2.5">
			<Alert.Root
				class="flex items-center justify-between gap-3 border-sky-500/35 bg-sky-500/10 py-2 text-sky-900 dark:text-sky-200"
			>
				<div class="flex items-center gap-2">
					<HardDriveUploadIcon class="size-4 shrink-0 text-sky-600 dark:text-sky-400" />
					<Alert.Description class="text-xs text-sky-900 dark:text-sky-200">
						RP2350 UF2 Bootloader Active — Mounted
						<code class="rounded bg-sky-500/15 px-1 py-0.5 font-mono text-[11px]">RP2350</code>
						Mass Storage Drive
					</Alert.Description>
				</div>
				<Button
					size="xs"
					onclick={() => engine.flashAndRun()}
					class="bg-amber-500 font-semibold text-zinc-950 hover:bg-amber-400"
				>
					<ZapIcon class="size-3" />
					<span>Flash MicroZig UF2</span>
				</Button>
			</Alert.Root>
		</div>
	{:else if engine.lastI2CError}
		<div class="border-b border-border px-4 py-2.5">
			<Alert.Root variant="destructive" class="py-2">
				<AlertTriangleIcon class="size-4" />
				<Alert.Title class="text-xs font-semibold">I2C1 Bus Fault</Alert.Title>
				<Alert.Description class="text-xs">{engine.lastI2CError}</Alert.Description>
			</Alert.Root>
		</div>
	{/if}

	<Card.Content class="p-3">
		<svg
			viewBox="0 0 880 330"
			class="bench-svg block h-auto w-full select-none rounded-lg border border-border/60"
			role="img"
			aria-label="Interactive Adafruit Feather RP2350 connected via two STEMMA QT cables to BH1750 light sensor and BME280 environmental sensor"
		>
			<defs>
				<pattern id="bench-grid" width="24" height="24" patternUnits="userSpaceOnUse">
					<path d="M 24 0 L 0 0 0 24" fill="none" stroke="var(--bench-grid)" stroke-width="1" />
				</pattern>
				<filter id="glow-neo" x="-80%" y="-80%" width="260%" height="260%">
					<feGaussianBlur stdDeviation="7" result="blur" />
					<feMerge>
						<feMergeNode in="blur" />
						<feMergeNode in="SourceGraphic" />
					</feMerge>
				</filter>
				<filter id="glow-red" x="-80%" y="-80%" width="260%" height="260%">
					<feGaussianBlur stdDeviation="4.5" result="blur" />
					<feMerge>
						<feMergeNode in="blur" />
						<feMergeNode in="SourceGraphic" />
					</feMerge>
				</filter>
				<filter id="glow-lux" x="-60%" y="-60%" width="220%" height="220%">
					<feGaussianBlur stdDeviation="6" result="blur" />
					<feMerge>
						<feMergeNode in="blur" />
						<feMergeNode in="SourceGraphic" />
					</feMerge>
				</filter>
				<linearGradient id="pcb-dark" x1="0%" y1="0%" x2="100%" y2="100%">
					<stop offset="0%" stop-color="#191e2b" />
					<stop offset="100%" stop-color="#0f131c" />
				</linearGradient>
				<linearGradient id="metal-can" x1="0%" y1="0%" x2="100%" y2="100%">
					<stop offset="0%" stop-color="#e2e8f0" />
					<stop offset="50%" stop-color="#94a3b8" />
					<stop offset="100%" stop-color="#cbd5e1" />
				</linearGradient>
			</defs>

			<!-- ESD Anti-static Workbench Mat -->
			<rect x="0" y="0" width="880" height="330" rx="12" fill="var(--bench-mat)" />
			<rect x="0" y="0" width="880" height="330" rx="12" fill="url(#bench-grid)" />

			<!-- Silkscreen bench labels -->
			<text x="26" y="28" class="bench-label">ADA-6000 · FEATHER RP2350 HSTX</text>
			<text x="468" y="28" class="bench-label">ADA-4681 · BH1750 LUX</text>
			<text x="688" y="28" class="bench-label">BME280 · TEMP / HUM / PRESS</text>

			<!-- Pause veil while halted -->
			{#if pausedDimOpacity > 0.005 && !engine.bootloaderMode}
				<rect
					x="0"
					y="0"
					width="880"
					height="330"
					rx="12"
					fill="#0f172a"
					opacity={pausedDimOpacity.toFixed(3)}
					class="pointer-events-none"
				/>
			{/if}

			<!-- Spring-animated PAUSED status pill badge -->
			{#if pausedBadgeVal > 0.02}
				<g
					transform="translate(804, 24) scale({(0.84 + pausedBadgeVal * 0.16).toFixed(3)})"
					opacity={Math.min(1, pausedBadgeVal).toFixed(2)}
					class="pointer-events-none"
				>
					<rect
						x="-50"
						y="-12"
						width="100"
						height="24"
						rx="12"
						fill="rgba(15, 23, 42, 0.9)"
						stroke="#f59e0b"
						stroke-opacity="0.7"
						stroke-width="1.3"
					/>
					<rect x="-36" y="-4.5" width="3" height="9" rx="1" fill="#fbbf24" />
					<rect x="-30.5" y="-4.5" width="3" height="9" rx="1" fill="#fbbf24" />
					<text
						x="8"
						y="3.5"
						text-anchor="middle"
						fill="#fde68a"
						font-family="var(--font-mono)"
						font-size="9.5"
						font-weight="700"
						letter-spacing="0.06em"
					>
						PAUSED
					</text>
				</g>
			{/if}

			<!-- 1. Adafruit Feather RP2350 -->
			<FeatherRP2350Svg
				{neoHex}
				{bootselDepth}
				{resetDepth}
				{bootselRipple}
				{resetBurst}
				{runBurst}
				{openDoc}
				{hoverHandlers}
			/>

			<!-- Cable #1: Feather RP2350 -> BH1750 -->
			<StemmaCableSvg
				hoverId="cable1"
				ariaLabel="Toggle STEMMA QT Cable 1 between Feather RP2350 and BH1750"
				tagConnected="ADA-4210 #1"
				connected={engine.cable1Connected}
				powerLive={engine.cable1Connected}
				busActive={busFlashing && engine.cable1Connected}
				geom={cable1Geom}
				burst={cable1Burst}
				hitX={370}
				hitWidth={96}
				leftCollarX={369}
				rightSocketX={462}
				vacantRectX={458}
				vacantArcCtrlX={448}
				vacantArcEndX={460}
				labelX={417}
				disconnectedPowerColor="#b91c1c"
				onToggle={() => engine.toggleCable1()}
				{hoverHandlers}
			/>

			<!-- 2. Adafruit BH1750 Light Sensor -->
			<BH1750Svg {luxIntensity} {openDoc} {hoverHandlers} />

			<!-- Cable #2: BH1750 -> BME280 -->
			<StemmaCableSvg
				hoverId="cable2"
				ariaLabel="Toggle STEMMA QT Cable 2 between BH1750 and BME280"
				tagConnected="ADA-4210 #2"
				connected={engine.cable2Connected}
				powerLive={engine.cable1Connected && engine.cable2Connected}
				busActive={busFlashing && engine.bme280Powered}
				geom={cable2Geom}
				burst={cable2Burst}
				hitX={610}
				hitWidth={80}
				leftCollarX={611}
				rightSocketX={686}
				vacantRectX={682}
				vacantArcCtrlX={674}
				vacantArcEndX={684}
				labelX={650}
				disconnectedPowerColor="#7f1d1d"
				onToggle={() => engine.toggleCable2()}
				{hoverHandlers}
			/>

			<!-- 3. BME280 Environmental Sensor -->
			<BME280Svg {tempHue} {openDoc} {hoverHandlers} />

			<!-- Bottom Status Legend Strip inside Canvas -->
			<g transform="translate(26, 282)">
				<rect
					x="0"
					y="0"
					width="828"
					height="32"
					rx="8"
					fill="var(--bench-legend-bg)"
					stroke="var(--bench-legend-border)"
				/>
				<circle cx="18" cy="16" r="4.5" fill={neoHex} />
				<text x="30" y="20" class="legend-text">NeoPixel GP21: {neoHex.toUpperCase()}</text>

				<circle cx="205" cy="16" r="4.5" fill={engine.redLedOn ? '#ff3b5c' : '#64748b'} />
				<text x="217" y="20" class="legend-text">
					Red LED GP7: {engine.redLedOn ? 'HIGH' : 'LOW'}
				</text>

				<text x="372" y="20" class="legend-text">
					STEMMA QT Bus:
					<tspan fill="var(--telemetry-hum)" font-weight="600">Blue=SDA(GP2)</tspan> ·
					<tspan fill="var(--telemetry-lux)" font-weight="600">Yellow=SCL(GP3)</tspan>
				</text>

				<text x="812" y="20" text-anchor="end" class="legend-text">
					{engine.bootloaderMode
						? 'UF2 BOOTLOADER'
						: !engine.running
							? 'PAUSED'
							: engine.sourceMode === 'serial'
								? 'USB SERIAL LIVE'
								: `POLL ${engine.parsedConfig.pollIntervalMs} ms`}
				</text>
			</g>

			<!-- Energetic I2C wake-up packet pulse traveling down connected bus when Resuming -->
			{#if runBurst?.running && engine.cable1Connected}
				{#key runBurst.key}
					<g class="pointer-events-none">
						<circle cx="378" cy="131" r="4.5" fill="#10d694" class="bus-wake-packet">
							<animate
								attributeName="cx"
								from="376"
								to={engine.cable2Connected ? '688' : '462'}
								dur="0.52s"
								calcMode="spline"
								keySplines="0.22 1 0.36 1"
								fill="freeze"
							/>
							<animate
								attributeName="opacity"
								values="0;1;1;0"
								keyTimes="0;0.12;0.82;1"
								dur="0.54s"
								fill="freeze"
							/>
						</circle>
					</g>
				{/key}
			{/if}
		</svg>
	</Card.Content>
</Card.Root>

<HardwareHoverCard activeId={hoveredId} anchorRect={hoverAnchor} />

<style>
	.bench-svg :global(.bench-label) {
		fill: var(--bench-label);
		font-family: var(--font-mono);
		font-size: 10.5px;
		font-weight: 600;
		letter-spacing: 0.05em;
	}

	.bench-svg :global(.pin-text) {
		fill: #94a3b8;
		font-family: var(--font-mono);
		font-size: 7.5px;
		font-weight: 600;
	}

	.bench-svg :global(.tiny-silk) {
		fill: #94a3b8;
		font-family: var(--font-mono);
		font-size: 8.5px;
	}

	.bench-svg :global(.chip-title) {
		fill: #f8fafc;
		font-family: var(--font-mono);
		font-size: 11px;
		font-weight: 700;
	}

	.bench-svg :global(.chip-sub) {
		fill: #94a3b8;
		font-family: var(--font-mono);
		font-size: 8.5px;
	}

	.bench-svg :global(.btn-label) {
		fill: #cbd5e1;
		font-family: var(--font-mono);
		font-size: 8.5px;
		font-weight: 600;
	}

	.bench-svg :global(.clickable-btn),
	.bench-svg :global(.clickable-cable),
	.bench-svg :global(.doc-hotspot) {
		cursor: pointer;
		transition: opacity 0.15s ease, filter 0.15s ease;
	}

	.bench-svg :global(.clickable-btn:hover),
	.bench-svg :global(.clickable-cable:hover) {
		opacity: 0.86;
	}

	.bench-svg :global(.doc-hotspot:hover) {
		filter: brightness(1.18);
	}

	.bench-svg :global(.chip-hotspot:hover .chip-body) {
		stroke: #fbbf24;
		stroke-width: 2.2;
	}

	.bench-svg :global(.cable-tag) {
		fill: var(--bench-label);
		font-family: var(--font-mono);
		font-size: 9px;
		font-weight: 600;
	}

	.bench-svg :global(.cable-tag.err) {
		fill: #e11d48;
	}

	:global(.dark) .bench-svg :global(.cable-tag.err) {
		fill: #fda4af;
	}

	.bench-svg :global(.cable-sub) {
		fill: var(--bench-label);
		opacity: 0.78;
		font-family: var(--font-sans);
		font-size: 8.5px;
	}

	.bench-svg :global(.sensor-readout) {
		font-family: var(--font-mono);
		font-size: 10.5px;
		font-weight: 700;
	}

	.bench-svg :global(.sensor-readout.lux) {
		fill: #facc15;
	}

	.bench-svg :global(.sensor-readout.env) {
		fill: #34d399;
	}

	.bench-svg :global(.addr-text) {
		fill: #e2e8f0;
		font-family: var(--font-mono);
		font-size: 9.5px;
		font-weight: 600;
	}

	.bench-svg :global(.legend-text) {
		fill: var(--bench-legend-text);
		font-family: var(--font-mono);
		font-size: 10.5px;
	}

	.bench-svg :global(.cable-wire) {
		transition: stroke 0.2s ease, stroke-width 0.16s ease;
	}

	.bench-svg :global(.vacant-socket-ring) {
		animation: vacant-pulse 1.8s ease-in-out infinite;
	}

	.bench-svg :global(.burst-ring) {
		transform-box: fill-box;
		transform-origin: center;
		animation: cable-burst-ring 0.42s cubic-bezier(0.16, 1, 0.3, 1) forwards;
	}

	.bench-svg :global(.burst-spark) {
		transform-box: fill-box;
		transform-origin: center;
		animation: cable-burst-spark 0.38s cubic-bezier(0.16, 1, 0.3, 1) forwards;
	}

	.bench-svg :global(.burst-snap) {
		transform-box: fill-box;
		transform-origin: center;
		animation: cable-snap-ring 0.44s cubic-bezier(0.16, 1, 0.3, 1) forwards;
	}

	@keyframes vacant-pulse {
		0%,
		100% {
			opacity: 0.95;
		}
		50% {
			opacity: 0.42;
		}
	}

	@keyframes cable-burst-ring {
		0% {
			transform: scale(0.4);
			opacity: 0.95;
		}
		100% {
			transform: scale(2.4);
			opacity: 0;
		}
	}

	@keyframes cable-burst-spark {
		0% {
			transform: scale(0.45);
			opacity: 1;
		}
		100% {
			transform: scale(1.45);
			opacity: 0;
		}
	}

	@keyframes cable-snap-ring {
		0% {
			transform: scale(0.5);
			opacity: 0.95;
		}
		100% {
			transform: scale(2.5);
			opacity: 0;
		}
	}

	.bench-svg :global(.switch-housing) {
		transition: fill 0.18s ease, stroke 0.18s ease;
	}

	.bench-svg :global(.btn-label.bootsel-active) {
		fill: #fcd34d;
	}

	.bench-svg :global(.bootsel-hold-ring) {
		transform-box: fill-box;
		transform-origin: center;
		animation: bootsel-hold-pulse 1.5s ease-in-out infinite;
	}

	.bench-svg :global(.btn-ripple) {
		transform-box: fill-box;
		transform-origin: center;
		animation: tactile-btn-ripple 0.46s cubic-bezier(0.16, 1, 0.3, 1) forwards;
	}

	.bench-svg :global(.chip-reboot-pulse) {
		transform-box: fill-box;
		transform-origin: center;
		animation: rp2350-reboot-pulse 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
	}

	@keyframes bootsel-hold-pulse {
		0%,
		100% {
			transform: scale(1);
			opacity: 0.85;
		}
		50% {
			transform: scale(1.08);
			opacity: 0.3;
		}
	}

	@keyframes tactile-btn-ripple {
		0% {
			transform: scale(0.75);
			opacity: 0.95;
		}
		100% {
			transform: scale(2.55);
			opacity: 0;
		}
	}

	@keyframes rp2350-reboot-pulse {
		0% {
			transform: scale(0.96);
			opacity: 0.95;
		}
		45% {
			transform: scale(1.12);
			opacity: 0.65;
		}
		100% {
			transform: scale(1.24);
			opacity: 0;
		}
	}

	.bench-svg :global(.pcb-body-border),
	.bench-svg :global(.chip-body) {
		transition: stroke 0.28s ease;
	}

	.bench-svg :global(.pcb-wake-shimmer) {
		animation: pcb-shimmer 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
	}

	.bench-svg :global(.chip-run-breathe) {
		transform-box: fill-box;
		transform-origin: center;
		animation: chip-breathe 2.4s ease-in-out infinite;
	}

	.bench-svg :global(.chip-resume-wave) {
		transform-box: fill-box;
		transform-origin: center;
		animation: chip-wake-ring 0.62s cubic-bezier(0.16, 1, 0.3, 1) forwards;
	}

	.bench-svg :global(.chip-resume-wave-delayed) {
		transform-box: fill-box;
		transform-origin: center;
		animation: chip-wake-ring 0.72s cubic-bezier(0.16, 1, 0.3, 1) 0.08s forwards;
		opacity: 0;
	}

	.bench-svg :global(.chip-pause-freeze) {
		transform-box: fill-box;
		transform-origin: center;
		animation: chip-freeze-ring 0.52s cubic-bezier(0.22, 1, 0.36, 1) forwards;
	}

	@keyframes pcb-shimmer {
		0% {
			opacity: 0.85;
		}
		100% {
			opacity: 0;
		}
	}

	@keyframes chip-breathe {
		0%,
		100% {
			transform: scale(1);
			opacity: 0.22;
		}
		50% {
			transform: scale(1.06);
			opacity: 0.58;
		}
	}

	@keyframes chip-wake-ring {
		0% {
			transform: scale(0.95);
			opacity: 0.95;
		}
		100% {
			transform: scale(1.42);
			opacity: 0;
		}
	}

	@keyframes chip-freeze-ring {
		0% {
			transform: scale(1.26);
			opacity: 0.9;
		}
		65% {
			transform: scale(0.98);
			opacity: 0.75;
		}
		100% {
			transform: scale(1);
			opacity: 0;
		}
	}
</style>
