<script lang="ts">
	import SignalTrace from './workbench/SignalTrace.svelte';
	import { ledColor } from '$lib/learning/howItWorks';
	import type { CycleRecording } from '$lib/sim/virtualBus';
	import { useEngine } from '$lib/sim/context';
	const engine = useEngine();
	import { rgbToHex } from '$lib/sim/metrics';
	import { docsDialog } from '$lib/stores/docsDialog.svelte';
	import { onboarding } from '$lib/stores/onboarding.svelte';
	import { discoveries } from '$lib/learning/hardware';
	import type { FeatherPinSpec } from '$lib/data/featherPinout';
	import type { HardwareDocTopicId } from '$lib/data/hardwareDocs';
	import type { OnboardingStepId } from '$lib/data/onboardingSteps';
	import type { WorkbenchHoverId } from '$lib/components/HardwareHoverCard.svelte';
	import FeatherRP2350Svg from './workbench/FeatherRP2350Svg.svelte';
	import BH1750Svg from './workbench/BH1750Svg.svelte';
	import BME280Svg from './workbench/BME280Svg.svelte';
	import StemmaCableSvg from './workbench/StemmaCableSvg.svelte';
	import UsbPowerCableSvg from './workbench/UsbPowerCableSvg.svelte';
	import { WorkbenchController } from './workbench/workbenchState.svelte';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import AlertTriangleIcon from '@lucide/svelte/icons/triangle-alert';
	import HardDriveUploadIcon from '@lucide/svelte/icons/hard-drive-upload';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import CableIcon from '@lucide/svelte/icons/cable';
	import PlugIcon from '@lucide/svelte/icons/plug';
	import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';

	interface Props {
		variant?: 'playground' | 'learn' | 'preview';
		guidedStep?: OnboardingStepId;
		setup?: { light: boolean; weather: boolean; highlight: 'kit' | 'first' | 'second' | 'buttons' };
	}

	let { variant = 'playground', guidedStep, setup }: Props = $props();

	const wb = new WorkbenchController(engine);

	let showHotspots = $state(false);
	let trace = $state.raw<CycleRecording | null>(null);
	let canTrace = $derived(!!engine.latestCycle && engine.running);

	$effect(() => {
		if (!trace) return;
		if (!canTrace) {
			trace = null;
			return;
		}
		const timer = setTimeout(() => trace = null, 3900);
		return () => clearTimeout(timer);
	});
	let neoHex = $derived(rgbToHex(engine.neoPixel.r, engine.neoPixel.g, engine.neoPixel.b));
	let luxIntensity = $derived(Math.min(1, Math.log10(Math.max(1, engine.env.lux + 1)) / 4.3));
	let tempHue = $derived(
		Math.max(0, Math.min(220, Math.round(215 - ((engine.env.tempC - 5) / 35) * 215)))
	);

	let bhMismatch = $derived(engine.bh1750Address !== engine.parsedConfig.bh1750Addr);
	let bmeMismatch = $derived(engine.bme280Address !== engine.parsedConfig.bme280Addr);
	let anyDialogOpen = $derived(docsDialog.isOpen || onboarding.activePopup !== null);

	$effect(() => {
		wb.onBusPulse(engine.lastI2CPulseAt);
	});
	$effect(() => {
		wb.syncUsb(engine.usbConnected);
	});
	$effect(() => {
		wb.syncCable1(engine.cable1Connected);
	});
	$effect(() => {
		wb.syncCable2(engine.cable2Connected);
	});
	$effect(() => {
		wb.syncBootsel(engine.bootselPressed);
	});
	$effect(() => {
		wb.syncReset(engine.resetSeq, engine.bootloaderMode);
	});
	$effect(() => {
		wb.syncRunState(engine.running, engine.bootloaderMode, engine.usbConnected);
	});
	$effect(() => {
		if (anyDialogOpen) {
			wb.clearHover();
		}
	});

	function hoverHandlers(id: WorkbenchHoverId) {
		return {
			onpointerenter: (e: PointerEvent) => {
				if (e.pointerType === 'touch') return;
				if (e.currentTarget instanceof Element) {
					wb.showHover(id, e.currentTarget, anyDialogOpen);
				}
			},
			onpointerleave: () => wb.scheduleHideHover(id),
			onfocus: (e: FocusEvent) => {
				if (e.currentTarget instanceof Element) {
					wb.showHover(id, e.currentTarget, anyDialogOpen, true);
				}
			},
			onblur: () => wb.scheduleHideHover(id),
		};
	}

	const topics = Object.keys(discoveries) as HardwareDocTopicId[];

	function openDoc(topic: HardwareDocTopicId, pin?: FeatherPinSpec) {
		wb.clearHover();
		const trigger = document.activeElement;
		docsDialog.open(topic, 'overview', trigger instanceof HTMLElement || trigger instanceof SVGElement ? trigger : null, engine, pin);
	}

	$effect(() => {
		const onDismiss = () => wb.clearHover();
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') wb.clearHover();
		};
		window.addEventListener('scroll', onDismiss, true);
		window.addEventListener('resize', onDismiss);
		window.addEventListener('keydown', onKeyDown);
		return () => {
			wb.destroy();
			window.removeEventListener('scroll', onDismiss, true);
			window.removeEventListener('resize', onDismiss);
			window.removeEventListener('keydown', onKeyDown);
		};
	});
</script>

<Card.Root class="gap-0 overflow-hidden py-0 {variant === 'playground' ? '' : 'bg-transparent ring-0'}">
	{#if variant === 'playground'}
		<Card.Header
			class="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/35 px-4 py-2.5"
		>
			<div class="flex flex-wrap items-center gap-x-2 gap-y-1">
				<Card.Title class="text-sm font-semibold">Virtual hardware</Card.Title>
				<div role="status" class="grid text-xs text-muted-foreground">
					<span class="col-start-1 row-start-1" class:invisible={!!trace}>
						Try the virtual cables and controls, or select a part to learn about it.
					</span>
					{#if trace}
						<p class="motion-enter col-start-1 row-start-1">
							Recorded cycle ·
							{#if trace.result.decision.rule === 'scan'}
								Devices found · {trace.result.decision.count}
							{:else}
								Light {trace.result.sample?.bh1750_ok ? 'replied' : 'did not reply'} ·
								Weather {trace.result.sample?.bme280_ok ? 'replied' : 'did not reply'}
							{/if}
							· {ledColor(trace).name} LED
						</p>
					{/if}
				</div>
			</div>

			<div class="flex flex-wrap items-center gap-1.5">
				<Button variant="outline" size="xs" class="min-w-26" disabled={!canTrace} aria-pressed={!!trace}
					onclick={() => trace = trace ? null : engine.latestCycle}>
					{trace ? 'End trace' : 'Trace last cycle'}
				</Button>
				<Button
					variant={showHotspots ? 'secondary' : 'outline'}
					size="xs"
					onclick={() => (showHotspots = !showHotspots)}
					aria-pressed={showHotspots}
					class={showHotspots
						? 'border-amber-500/45 bg-amber-500/15 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300'
						: ''}
				>
					<SparklesIcon class="size-3" />
					<span>{showHotspots ? 'Hide Hotspots' : 'Show Hotspots'}</span>
				</Button>
			</div>
		</Card.Header>
	{/if}

	{#if variant === 'playground'}
		{#if engine.bootloaderMode}
			<div class="border-b border-border px-4 py-2.5">
				<Alert.Root
					class="flex items-center justify-between gap-3 border-sky-500/35 bg-sky-500/10 py-2 text-sky-900 dark:text-sky-200"
				>
					<div class="flex items-center gap-2">
						<HardDriveUploadIcon class="size-4 shrink-0 text-sky-600 dark:text-sky-400" />
						<Alert.Description class="text-xs text-sky-900 dark:text-sky-200">
							Simulated USB bootloader active. Flash &amp; Run restarts the virtual board.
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
	{/if}

		<Card.Content class={variant === 'playground' ? 'p-3' : 'p-0'}>
			<svg
				viewBox={setup ? (setup.highlight === 'buttons' ? '-48 46 434 216' :
					setup.light && setup.weather ? '0 46 880 216' : setup.light || setup.weather ? '0 46 662 216' : '8 46 384 216') : variant === 'preview' ? '-92 40 972 220' : variant === 'learn' ? '-92 0 972 265' : '-92 0 972 330'}
				class="bench-svg {variant === 'preview' ? 'bench-preview' : ''} block h-auto w-full select-none {variant === 'playground' ? 'rounded-lg border border-border/60' : 'rounded-xl'} {showHotspots
					? 'hotspots-visible'
					: ''}"
				role={variant === 'preview' ? 'img' : 'group'}
				aria-label="Virtual workbench with a USB power cable, a board, a light sensor and a weather sensor"
			>
			<defs>
				<radialGradient id="bench-light">
					<stop stop-color="#fbbf24" />
					<stop offset="1" stop-color="#fbbf24" stop-opacity="0" />
				</radialGradient>
				<radialGradient id="bench-heat">
					<stop class="air" stop-color="hsl({tempHue} 90% 55%)" />
					<stop class="air" offset="1" stop-color="hsl({tempHue} 90% 55%)" stop-opacity="0" />
				</radialGradient>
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
			<rect x="-92" y="0" width="972" height="330" rx="12" fill="var(--bench-mat)" />
			<rect x="-92" y="0" width="972" height="330" rx="12" fill="url(#bench-grid)" />

			<g class="pointer-events-none" aria-hidden="true">
				<rect class="air" x="-92" width="972" height="330" fill="#172554" opacity={0.14 * (1 - luxIntensity)} />
				<ellipse class="air" cx="538" cy="128" rx="230" ry="180" fill="url(#bench-light)" opacity={luxIntensity ** 2 * .64} />
				<ellipse class="air" cx="772" cy="124" rx="164" ry="154" fill="url(#bench-heat)" opacity={engine.bme280Powered ? .32 : .08} />
				<g class="air" fill="#38bdf8" opacity={engine.bme280Powered ? Math.max(0, (engine.env.humPct - 45) / 80) : 0}>
					{#each [[680,86,3], [671,99,4], [864,170,4], [859,184,2], [697,224,3]] as [x,y,r]}
						<circle cx={x} cy={y} {r} />
					{/each}
				</g>
			</g>

			<!-- Silkscreen bench labels -->
			<text x="-74" y="28" class="bench-heading">USB power</text>
			<text x="-74" y="46" class="bench-label">USB-C · 5 V</text>
			<text x="26" y="28" class="bench-heading">Board</text>
			<text x="26" y="46" class="bench-label">Feather RP2350</text>
			<text x="468" y="28" class="bench-heading">Light sensor</text>
			<text x="468" y="46" class="bench-label">BH1750</text>
			<text x="688" y="28" class="bench-heading">Weather sensor</text>
			<text x="688" y="46" class="bench-label">BME280</text>

			<!-- Pause / Unpowered veil -->
			{#if variant === 'playground' && wb.pausedDimOpacity > 0.005 && !engine.bootloaderMode && engine.usbConnected}
				<rect
					x="-92"
					y="0"
					width="972"
					height="330"
					rx="12"
					fill="#0f172a"
					opacity={wb.pausedDimOpacity.toFixed(3)}
					class="pointer-events-none"
				/>
			{/if}

			<!-- Spring-animated PAUSED status pill badge -->
			{#if variant === 'playground' && wb.pausedBadgeVal > 0.02}
				<g
					transform="translate(804, 24) scale({(0.84 + wb.pausedBadgeVal * 0.16).toFixed(3)})"
					opacity={Math.min(1, wb.pausedBadgeVal).toFixed(2)}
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

			{#if !setup || setup.highlight === 'buttons'}
			<UsbPowerCableSvg
				connected={engine.usbConnected}
				geom={wb.usbGeom}
				burst={wb.usbBurst}
				highlighted={guidedStep === 'power_usb'}
				onToggle={() => engine.toggleUsbPower()}
				{hoverHandlers}
			/>

			{/if}

			<!-- 1. Adafruit Feather RP2350 -->
			<FeatherRP2350Svg
				{neoHex}
				bootselDepth={wb.bootselDepth}
				resetDepth={wb.resetDepth}
				bootselRipple={wb.bootselRipple}
				resetBurst={wb.resetBurst}
				runBurst={wb.runBurst}
				{openDoc}
				{hoverHandlers}
			/>

			{#if !setup || (setup.highlight !== 'buttons' && (setup.light || setup.weather))}
			<!-- Cable #1: Feather RP2350 -> BH1750 -->
			<StemmaCableSvg
				hoverId="cable1"
				ariaLabel="{engine.cable1Connected ? 'Disconnect' : 'Connect'} the light sensor cable"
				tagConnected="ADA-4210 #1"
				connected={engine.cable1Connected}
				powerLive={engine.usbConnected && engine.cable1Connected}
				busActive={wb.busFlashing && engine.bh1750Powered}
				geom={wb.cable1Geom}
				burst={wb.cable1Burst}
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
			{#if !setup || setup.light}<BH1750Svg {luxIntensity} {openDoc} {hoverHandlers} />{/if}

			{#if !setup || (setup.light && setup.weather)}
			<!-- Cable #2: BH1750 -> BME280 -->
			<StemmaCableSvg
				hoverId="cable2"
				ariaLabel="{engine.cable2Connected ? 'Disconnect' : 'Connect'} the weather sensor cable"
				tagConnected="ADA-4210 #2"
				connected={engine.cable2Connected}
				powerLive={engine.bme280Powered}
				busActive={wb.busFlashing && engine.bme280Powered}
				geom={wb.cable2Geom}
				burst={wb.cable2Burst}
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

			{/if}
			{#if !setup || setup.weather}
				<g transform={setup && !setup.light ? 'translate(-224 0)' : undefined}>
					<BME280Svg {tempHue} {openDoc} {hoverHandlers} />
				</g>
			{/if}
			{/if}
			{#if setup}
				<g fill="none" stroke="#fbbf24" stroke-width="5">
					{#if setup.highlight === 'buttons'}
						<circle cx="122" cy="182" r="15" />
						<circle cx="76" cy="182" r="15" />
					{:else if setup.highlight === 'first'}
						<rect x="332" y="98" width="158" height="58" rx="12" />
					{:else if setup.highlight === 'second'}
						<rect x="584" y="98" width="130" height="58" rx="12" />
					{/if}
				</g>
			{/if}

			{#if variant === 'preview' && engine.latestCycle}
				<SignalTrace cycle={engine.latestCycle} preview />
			{:else if trace && canTrace}
				<SignalTrace cycle={trace} />
			{/if}

			{#if engine.parsedConfig.mode !== 'scan'}
				<g class="pointer-events-none" fill="none" stroke="#f59e0b" stroke-width="2">
					{#if bhMismatch && engine.bh1750Powered}<rect class="mismatch" x="492" y="178" width="92" height="28" rx="8" />{/if}
					{#if bmeMismatch && engine.bme280Powered}<rect class="mismatch" x="724" y="180" width="96" height="28" rx="8" />{/if}
				</g>
			{/if}

			<!-- Guided Walkthrough Spotlight Callouts -->
			{#if guidedStep}
				<g class="pointer-events-none">
					{#if guidedStep === 'power_usb' && !engine.usbConnected}
						<rect
							x="-84"
							y="112"
							width="112"
							height="118"
							rx="10"
							class="guided-spotlight amber"
						/>
						<text x="-28" y="102" text-anchor="middle" class="hotspot-tag doc">
							USB CABLE
						</text>
					{:else if guidedStep === 'connect_bh1750' && !engine.cable1Connected}
						<rect
							x="368"
							y="104"
							width="102"
							height="118"
							rx="10"
							class="guided-spotlight sky"
						/>
						<text x="419" y="95" text-anchor="middle" class="hotspot-tag action">
							LIGHT SENSOR CABLE
						</text>
					{:else if guidedStep === 'try_light'}
						<rect
							x="104"
							y="108"
							width="36"
							height="46"
							rx="8"
							class="guided-spotlight amber"
						/>
						<text x="122" y="102" text-anchor="middle" class="hotspot-tag doc">
							BOARD LIGHT
						</text>
						<rect
							x="498"
							y="96"
							width="80"
							height="82"
							rx="10"
							class="guided-spotlight amber"
						/>
						<text x="538" y="88" text-anchor="middle" class="hotspot-tag doc">
							LIGHT SENSOR
						</text>
					{:else if guidedStep === 'connect_bme280' && !engine.cable2Connected}
						<rect
							x="608"
							y="104"
							width="88"
							height="118"
							rx="10"
							class="guided-spotlight emerald"
						/>
						<text x="652" y="95" text-anchor="middle" class="hotspot-tag emerald">
							WEATHER SENSOR CABLE
						</text>
					{/if}
				</g>
			{/if}

			<!-- Optional Discoverability Hotspot Callout Overlay -->
			{#if showHotspots}
				<g class="pointer-events-none hotspot-overlay">
					<!-- Interactive actions (sky dashed) -->
					<rect x="-82" y="116" width="102" height="66" rx="8" class="hotspot-action-box" />
					<text x="-31" y="109" text-anchor="middle" class="hotspot-tag action">USB POWER</text>

					<rect x="372" y="102" width="90" height="58" rx="8" class="hotspot-action-box" />
					<text x="417" y="96" text-anchor="middle" class="hotspot-tag action">CLICK CABLE</text>

					<rect x="612" y="102" width="76" height="58" rx="8" class="hotspot-action-box" />
					<text x="650" y="96" text-anchor="middle" class="hotspot-tag action">CLICK CABLE</text>

					<rect x="52" y="166" width="102" height="56" rx="8" class="hotspot-action-box" />
					<text x="103" y="234" text-anchor="middle" class="hotspot-tag action">BOOTSEL / RESET</text>

					<rect x="492" y="196" width="90" height="32" rx="7" class="hotspot-action-box" />
					<text x="537" y="241" text-anchor="middle" class="hotspot-tag action">ADDR JUMPER</text>

					<rect x="716" y="196" width="92" height="32" rx="7" class="hotspot-action-box" />
					<text x="762" y="241" text-anchor="middle" class="hotspot-tag action">SDO JUMPER</text>

					<!-- Docs hotspots (amber dashed) -->
					<rect x="164" y="102" width="78" height="78" rx="8" class="hotspot-doc-box" />
					<text x="203" y="96" text-anchor="middle" class="hotspot-tag doc">RP2350 DOCS</text>

					<rect x="506" y="104" width="64" height="56" rx="8" class="hotspot-doc-box" />
					<text x="538" y="96" text-anchor="middle" class="hotspot-tag doc">BH1750 DOCS</text>

					<rect x="730" y="104" width="64" height="56" rx="8" class="hotspot-doc-box" />
					<text x="762" y="96" text-anchor="middle" class="hotspot-tag doc">BME280 DOCS</text>
				</g>
			{/if}

			<!-- Bottom Status Legend Strip inside Canvas -->
			{#if variant === 'playground'}
			<g transform="translate(-66, 282)">
				<rect
					x="0"
					y="0"
					width="920"
					height="32"
					rx="8"
					fill="var(--bench-legend-bg)"
					stroke="var(--bench-legend-border)"
				/>
				<circle cx="18" cy="16" r="4.5" fill={engine.usbConnected ? neoHex : '#475569'} />
				<text x="30" y="20" class="legend-text">
					NeoPixel GP21: {engine.usbConnected ? neoHex.toUpperCase() : 'OFF'}
				</text>

				<circle
					cx="222"
					cy="16"
					r="4.5"
					fill={engine.usbConnected && engine.redLedOn ? '#ff3b5c' : '#64748b'}
				/>
				<text x="234" y="20" class="legend-text">
					Red LED GP7: {engine.usbConnected ? (engine.redLedOn ? 'HIGH' : 'LOW') : 'OFF'}
				</text>

				<text x="404" y="20" class="legend-text">
					STEMMA QT Bus:
					<tspan fill="var(--telemetry-hum)" font-weight="600">Blue=SDA(GP2)</tspan> ·
					<tspan fill="var(--telemetry-lux)" font-weight="600">Yellow=SCL(GP3)</tspan>
				</text>

				<text x="904" y="20" text-anchor="end" class="legend-text">
					{!engine.usbConnected
						? 'NO POWER'
						: engine.bootloaderMode
							? 'UF2 BOOTLOADER'
							: !engine.running
								? 'PAUSED'
								: `POLL ${engine.parsedConfig.pollIntervalMs} ms`}
				</text>
			</g>

			{/if}
			<!-- Energetic I2C wake-up packet pulse traveling down connected bus when Resuming -->
			{#if !trace && wb.runBurst?.running && engine.bh1750Powered && engine.running}
				{#key wb.runBurst.key}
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

	<!-- Accessible & Touch-Friendly Bench Quick Controls -->
	{#if variant === 'playground'}
	<details class="border-t px-4 py-2 text-sm">
		<summary class="w-fit cursor-pointer py-2 font-semibold">Explore the hardware</summary>
		<div class="grid grid-cols-2 gap-2 pb-2 sm:grid-cols-3">
			{#each topics as topic}
				<Button variant="outline" class="h-auto min-h-11 whitespace-normal" aria-haspopup="dialog"
					onclick={() => openDoc(topic)}>{discoveries[topic].name}</Button>
			{/each}
		</div>
	</details>
	<div
		class="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/25 px-3.5 py-2.5"
	>
		<div class="flex flex-wrap items-center gap-1.5">
			<span
				class="mr-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
			>
				Bench Controls:
			</span>

			<Button
				variant="outline"
				size="xs"
				onclick={() => engine.toggleUsbPower()}
				aria-pressed={engine.usbConnected}
				class="h-auto min-h-9 max-w-full py-1 font-mono text-xs whitespace-normal {engine.usbConnected
					? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
					: 'border-amber-500/45 bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:text-amber-300'}"
			>
				<PlugIcon class="size-3" />
				<span>Virtual board power · {engine.usbConnected ? 'On' : 'Off'}</span>
			</Button>

			<Button
				variant="outline"
				size="xs"
				onclick={() => engine.toggleCable1()}
				aria-pressed={engine.cable1Connected}
				class="h-auto min-h-9 max-w-full py-1 font-mono text-xs whitespace-normal {engine.cable1Connected
					? 'border-sky-500/35 bg-sky-500/10 text-sky-700 hover:bg-sky-500/20 dark:text-sky-300'
					: 'border-rose-500/40 bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300'}"
			>
				<CableIcon class="size-3" />
				<span>Light sensor cable · {engine.cable1Connected ? 'Connected' : 'Disconnected'}</span>
			</Button>

			<Button
				variant="outline"
				size="xs"
				onclick={() => engine.toggleCable2()}
				aria-pressed={engine.cable2Connected}
				class="h-auto min-h-9 max-w-full py-1 font-mono text-xs whitespace-normal {engine.cable2Connected
					? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
					: 'border-rose-500/40 bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300'}"
			>
				<CableIcon class="size-3" />
				<span>Weather sensor cable · {engine.cable2Connected ? 'Connected' : 'Disconnected'}</span>
			</Button>

			<Button
				variant="outline"
				size="xs"
				onclick={() => engine.toggleBH1750Address()}
				class="min-h-9 font-mono text-xs {bhMismatch && engine.parsedConfig.mode !== 'scan' ? 'motion-confirm' : ''} {bhMismatch
					? 'border-amber-500/50 bg-amber-500/15 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300'
					: ''}"
			>
				<SlidersHorizontalIcon class="size-3" />
				<span>BH1750: 0x{engine.bh1750Address.toString(16).toUpperCase()}</span>
			</Button>

			<Button
				variant="outline"
				size="xs"
				onclick={() => engine.toggleBME280Address()}
				class="min-h-9 font-mono text-xs {bmeMismatch && engine.parsedConfig.mode !== 'scan' ? 'motion-confirm' : ''} {bmeMismatch
					? 'border-amber-500/50 bg-amber-500/15 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300'
					: ''}"
			>
				<SlidersHorizontalIcon class="size-3" />
				<span>BME280: 0x{engine.bme280Address.toString(16).toUpperCase()}</span>
			</Button>
		</div>

		<Button
			variant="outline"
			size="xs"
			disabled={!engine.usbConnected}
			onclick={() => (engine.bootloaderMode ? engine.flashAndRun() : engine.enterBootloader())}
			class="h-auto min-h-9 max-w-full py-1 font-mono text-xs whitespace-normal {engine.bootloaderMode
				? 'border-amber-500/45 bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:text-amber-300'
				: 'border-sky-500/35 bg-sky-500/10 text-sky-700 hover:bg-sky-500/20 dark:text-sky-300'}"
		>
			{#if engine.bootloaderMode}
				<ZapIcon class="size-3" />
				<span>Flash &amp; Exit UF2</span>
			{:else}
				<HardDriveUploadIcon class="size-3" />
				<span>BOOTSEL + RESET (UF2)</span>
			{/if}
		</Button>
	</div>
	{/if}
</Card.Root>

{#if variant !== 'preview'}
	{#await import('./HardwareHoverCard.svelte') then { default: HardwareHoverCard }}
		<HardwareHoverCard activeId={wb.hoveredId} anchorRect={wb.hoverAnchor} />
	{:catch}
		<p role="status">Hardware previews could not load. Open Reference for part details.</p>
	{/await}
{/if}

<style>
	.bench-preview .bench-label,
	.bench-preview :global(.cable-sub) {
		display: none;
	}

	.bench-svg .bench-heading {
		fill: var(--bench-label);
		font-size: 15px;
		font-weight: 700;
	}

	.bench-svg .bench-label {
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

	.bench-svg :global(.pin-hotspot .pin-hit) {
		fill: transparent;
		stroke: transparent;
		transition: fill 0.14s ease, stroke 0.14s ease;
	}

	.bench-svg :global(.pin-hotspot:hover .pin-hit),
	.bench-svg :global(.pin-hotspot:focus-visible .pin-hit) {
		fill: rgba(250, 204, 21, 0.14);
		stroke: rgba(250, 204, 21, 0.65);
		stroke-width: 1;
	}

	.bench-svg :global(.pin-hotspot:hover .pin-text),
	.bench-svg :global(.pin-hotspot:focus-visible .pin-text),
	.bench-svg :global(.pin-hotspot:hover .tiny-silk),
	.bench-svg :global(.pin-hotspot:focus-visible .tiny-silk) {
		fill: #f8fafc;
	}

	.bench-svg :global(.pin-hotspot:focus-visible) {
		outline: none;
	}

	.bench-svg :global(.chip-hotspot:hover .chip-body) {
		stroke: #fbbf24;
		stroke-width: 2.2;
	}

	.hotspot-action-box {
		fill: rgba(56, 189, 248, 0.08);
		stroke: #38bdf8;
		stroke-width: 1.4;
		stroke-dasharray: 4 3;
		animation: hotspot-pulse 2s ease-in-out infinite;
	}

	.hotspot-doc-box {
		fill: rgba(245, 158, 11, 0.08);
		stroke: #f59e0b;
		stroke-width: 1.4;
		stroke-dasharray: 4 3;
		animation: hotspot-pulse 2s ease-in-out infinite;
	}

	.hotspot-tag {
		font-family: var(--font-mono);
		font-size: 8px;
		font-weight: 700;
		letter-spacing: 0.06em;
	}

	.hotspot-tag.action {
		fill: #0284c7;
	}

	.hotspot-tag.doc {
		fill: #d97706;
	}

	.hotspot-tag.emerald {
		fill: #059669;
	}

	:global(.dark) .hotspot-tag.action {
		fill: #7dd3fc;
	}

	:global(.dark) .hotspot-tag.doc {
		fill: #fcd34d;
	}

	:global(.dark) .hotspot-tag.emerald {
		fill: #6ee7b7;
	}

	.guided-spotlight {
		stroke-width: 2;
		stroke-dasharray: 6 4;
		animation: hotspot-pulse 1.5s ease-in-out infinite;
	}

	.guided-spotlight.amber {
		fill: rgba(245, 158, 11, 0.08);
		stroke: #f59e0b;
	}

	.guided-spotlight.sky {
		fill: rgba(56, 189, 248, 0.08);
		stroke: #38bdf8;
	}

	.guided-spotlight.emerald {
		fill: rgba(16, 185, 129, 0.08);
		stroke: #10b981;
	}

	@media (prefers-reduced-motion: reduce) {
		.bench-svg :global(*) {
			animation: none !important;
			transition: none !important;
		}

		.bus-wake-packet {
			display: none;
		}
	}

	@keyframes hotspot-pulse {
		0%,
		100% {
			opacity: 0.95;
		}
		50% {
			opacity: 0.5;
		}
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

	.air, .bench-svg :global(.sensor-glow) {
		transition: opacity var(--motion-hardware), stop-color var(--motion-hardware),
			fill var(--motion-hardware), r var(--motion-hardware);
	}
	.bench-preview :global(.chip-run-breathe) { display: none; }
	@media (prefers-reduced-motion: no-preference) {
		.bench-preview :global(.board-light) { animation: illuminate 500ms 2450ms backwards; }
		.bench-preview :global(.sensor-glow) { animation: warm-up 550ms 480ms backwards; }
	}
	.mismatch { animation: mismatch var(--motion-confirm) ease-out; }
	@keyframes mismatch { 30% { stroke-width: 5px; } }
	@keyframes illuminate { from { fill: #1e293b; } }
	@keyframes warm-up { from { opacity: .2; } }
</style>
