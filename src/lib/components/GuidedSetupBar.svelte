<script lang="ts">
	import { engine } from '$lib/sim/engine.svelte';
	import { rgbToHex } from '$lib/sim/metrics';
	import { onboarding, ONBOARDING_STEPS } from '$lib/stores/onboarding.svelte';
	import type { PageTab } from './SidebarNav.svelte';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Slider } from '$lib/components/ui/slider/index.js';

	import CheckIcon from '@lucide/svelte/icons/check';
	import PlugIcon from '@lucide/svelte/icons/plug';
	import CableIcon from '@lucide/svelte/icons/cable';
	import SunIcon from '@lucide/svelte/icons/sun';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import LampDeskIcon from '@lucide/svelte/icons/lamp-desk';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';
	import TerminalIcon from '@lucide/svelte/icons/terminal';
	import CodeIcon from '@lucide/svelte/icons/code-xml';
	import ActivityIcon from '@lucide/svelte/icons/activity';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';

	interface Props {
		onNavigate?: (page: PageTab, consoleTab?: 'serial' | 'i2c') => void;
	}

	let { onNavigate }: Props = $props();

	let currentStepIdx = $derived(onboarding.stepIndex);
	let currentMeta = $derived(onboarding.currentMeta);
	let neoHex = $derived(rgbToHex(engine.neoPixel.r, engine.neoPixel.g, engine.neoPixel.b));
	let isDarkTriggered = $derived(engine.env.lux < engine.parsedConfig.luxDarkThreshold);

	function setQuickLux(lux: number) {
		engine.env.lux = lux;
		onboarding.markLightTested();
	}

	function launchExplorePage(page: PageTab, consoleTab?: 'serial' | 'i2c') {
		onboarding.finish();
		onNavigate?.(page, consoleTab);
	}
</script>

<Card.Root
	class="gap-0 overflow-hidden border-amber-500/35 bg-gradient-to-br from-amber-500/[0.06] via-card to-sky-500/[0.04] py-0 shadow-xs"
>
	<!-- Stepper Progress Header -->
	<div
		class="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-muted/30 px-4 py-2"
	>
		<div class="flex flex-wrap items-center gap-1.5" role="list" aria-label="Guided setup steps">
			{#each ONBOARDING_STEPS as s, i (s.id)}
				{@const isDone = i < currentStepIdx}
				{@const isCurrent = i === currentStepIdx}
				<div
					role="listitem"
					aria-current={isCurrent ? 'step' : undefined}
					class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors {isDone
						? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
						: isCurrent
							? 'border-amber-500/50 bg-amber-500/15 font-semibold text-amber-800 dark:text-amber-200'
							: 'border-border/70 bg-background/50 text-muted-foreground'}"
				>
					<span
						class="flex size-4 shrink-0 items-center justify-center rounded-full font-mono text-[9.5px] font-bold {isDone
							? 'bg-emerald-500 text-zinc-950'
							: isCurrent
								? 'bg-amber-500 text-zinc-950'
								: 'bg-muted text-muted-foreground'}"
					>
						{#if isDone}
							<CheckIcon class="size-2.5 stroke-[3]" />
						{:else}
							{s.number}
						{/if}
					</span>
					<span class="hidden sm:inline">{s.shortLabel}</span>
				</div>
			{/each}
		</div>

		<Button
			variant="ghost"
			size="xs"
			onclick={() => onboarding.skipAndPowerAll(engine)}
			class="text-muted-foreground hover:text-foreground"
		>
			<ZapIcon class="size-3" />
			<span>Skip &amp; Power All</span>
		</Button>
	</div>

	<!-- Active Step Body -->
	<div class="flex flex-col gap-3 px-4 py-3">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<div class="flex min-w-0 items-start gap-3">
				<span
					class="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
				>
					{#if onboarding.step === 'power_usb'}
						<PlugIcon class="size-4.5" />
					{:else if onboarding.step === 'connect_bh1750' || onboarding.step === 'connect_bme280'}
						<CableIcon class="size-4.5" />
					{:else if onboarding.step === 'try_light'}
						<SunIcon class="size-4.5" />
					{:else}
						<SparklesIcon class="size-4.5" />
					{/if}
				</span>

				<div class="min-w-0">
					<div class="flex flex-wrap items-center gap-2">
						<Badge
							variant="outline"
							class="border-amber-500/40 bg-amber-500/10 font-mono text-[10px] font-semibold text-amber-800 dark:text-amber-300"
						>
							STEP {currentMeta.number} OF {ONBOARDING_STEPS.length}
						</Badge>
						<h2 class="text-sm font-bold tracking-tight text-foreground">
							{currentMeta.title}
						</h2>
					</div>
					<p class="mt-0.5 text-xs leading-relaxed text-muted-foreground">
						{currentMeta.instruction}
					</p>
				</div>
			</div>

			<!-- Step Quick-Action Button -->
			<div class="flex shrink-0 items-center gap-2">
				{#if onboarding.step === 'power_usb'}
					<Button
						size="sm"
						onclick={() => engine.powerOn()}
						class="bg-amber-500 font-semibold text-zinc-950 shadow-xs hover:bg-amber-400"
					>
						<PlugIcon class="size-3.5" />
						<span>Plug USB-C Power</span>
					</Button>
				{:else if onboarding.step === 'connect_bh1750'}
					<Button
						size="sm"
						onclick={() => {
							if (!engine.usbConnected) engine.powerOn();
							if (!engine.cable1Connected) engine.toggleCable1();
						}}
						class="bg-sky-500 font-semibold text-zinc-950 shadow-xs hover:bg-sky-400"
					>
						<CableIcon class="size-3.5" />
						<span>Plug Cable #1 (BH1750)</span>
					</Button>
				{:else if onboarding.step === 'connect_bme280'}
					<Button
						size="sm"
						onclick={() => {
							if (!engine.usbConnected) engine.powerOn();
							if (!engine.cable1Connected) engine.toggleCable1();
							if (!engine.cable2Connected) engine.toggleCable2();
						}}
						class="bg-emerald-500 font-semibold text-zinc-950 shadow-xs hover:bg-emerald-400"
					>
						<CableIcon class="size-3.5" />
						<span>Plug Cable #2 (BME280)</span>
					</Button>
				{:else if onboarding.step === 'explore'}
					<Button
						size="sm"
						onclick={() => onboarding.finish()}
						class="bg-emerald-500 font-semibold text-zinc-950 shadow-xs hover:bg-emerald-400"
					>
						<ShieldCheckIcon class="size-3.5" />
						<span>Finish Guide</span>
					</Button>
				{/if}
			</div>
		</div>

		<!-- Step 3 Interactive Light Experiment Panel -->
		{#if onboarding.step === 'try_light'}
			<div
				class="flex flex-col gap-3 rounded-lg border border-border bg-background/75 p-3 sm:flex-row sm:items-center sm:justify-between"
			>
				<div class="flex flex-1 flex-col gap-2">
					<div class="flex flex-wrap items-center gap-1.5">
						<Button
							variant={isDarkTriggered ? 'default' : 'outline'}
							size="xs"
							onclick={() => setQuickLux(25)}
							class={isDarkTriggered
								? 'bg-indigo-600 text-white hover:bg-indigo-500'
								: ''}
						>
							<MoonIcon class="size-3" />
							<span>Dark Room (25 lx)</span>
						</Button>
						<Button variant="outline" size="xs" onclick={() => setQuickLux(640)}>
							<LampDeskIcon class="size-3" />
							<span>Office (640 lx)</span>
						</Button>
						<Button variant="outline" size="xs" onclick={() => setQuickLux(15000)}>
							<SunIcon class="size-3" />
							<span>Bright Sun (15,000 lx)</span>
						</Button>

						<div
							class="ml-auto flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-0.5 font-mono text-[11px]"
						>
							<span
								class="size-2.5 rounded-full"
								style="background-color: {neoHex}; box-shadow: 0 0 6px {neoHex};"
							></span>
							<span class="font-semibold" style:color="var(--telemetry-lux)">
								{Math.round(engine.env.lux).toLocaleString()} lx
							</span>
							<span class="text-muted-foreground">·</span>
							<span class="text-muted-foreground">
								{isDarkTriggered ? 'NeoPixel Indigo (Dark!)' : 'NeoPixel Active'}
							</span>
						</div>
					</div>

					<div class="flex items-center gap-3">
						<span class="shrink-0 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
							Ambient Lux
						</span>
						<Slider
							type="single"
							min={0}
							max={2000}
							step={10}
							value={Math.min(2000, engine.env.lux)}
							onValueChange={(v) => {
								engine.env.lux = v;
								onboarding.markLightTested();
							}}
							aria-label="Test ambient light level in lux"
							class="flex-1"
						/>
						<span class="w-16 shrink-0 text-right font-mono text-[11px] text-muted-foreground">
							0–2k lx
						</span>
					</div>
				</div>

				<div class="flex shrink-0 items-center gap-2 sm:border-l sm:border-border sm:pl-3">
					{#if onboarding.lightTested}
						<Button
							size="sm"
							onclick={() => onboarding.advanceFromLightTest()}
							class="bg-emerald-500 font-semibold text-zinc-950 shadow-xs hover:bg-emerald-400"
						>
							<CheckIcon class="size-3.5" />
							<span>Next: Connect BME280</span>
							<ArrowRightIcon class="size-3.5" />
						</Button>
					{:else}
						<Button
							variant="outline"
							size="sm"
							onclick={() => onboarding.advanceFromLightTest()}
						>
							<span>Next Step</span>
							<ArrowRightIcon class="size-3.5" />
						</Button>
					{/if}
				</div>
			</div>
		{/if}

		<!-- Step 5 Next-Action Exploration Cards -->
		{#if onboarding.step === 'explore'}
			<div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
				<button
					type="button"
					onclick={() => launchExplorePage('environment')}
					class="group flex items-start gap-2.5 rounded-lg border border-border bg-background/80 p-2.5 text-left transition-colors hover:border-amber-500/45 hover:bg-amber-500/[0.06]"
				>
					<span
						class="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300"
					>
						<SlidersHorizontalIcon class="size-3.5" />
					</span>
					<div class="min-w-0">
						<div class="text-xs font-semibold text-foreground group-hover:text-amber-700 dark:group-hover:text-amber-300">
							Simulate Weather
						</div>
						<div class="text-[11px] text-muted-foreground">
							Try Espresso Steam, Storm Front, or Live Wave
						</div>
					</div>
				</button>

				<button
					type="button"
					onclick={() => launchExplorePage('console', 'i2c')}
					class="group flex items-start gap-2.5 rounded-lg border border-border bg-background/80 p-2.5 text-left transition-colors hover:border-sky-500/45 hover:bg-sky-500/[0.06]"
				>
					<span
						class="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-sky-500/15 text-sky-700 dark:text-sky-300"
					>
						<TerminalIcon class="size-3.5" />
					</span>
					<div class="min-w-0">
						<div class="text-xs font-semibold text-foreground group-hover:text-sky-700 dark:group-hover:text-sky-300">
							Inspect I2C1 Bus
						</div>
						<div class="text-[11px] text-muted-foreground">
							Watch live 0x23 &amp; 0x76 hex frames and ACKs
						</div>
					</div>
				</button>

				<button
					type="button"
					onclick={() => launchExplorePage('code')}
					class="group flex items-start gap-2.5 rounded-lg border border-border bg-background/80 p-2.5 text-left transition-colors hover:border-purple-500/45 hover:bg-purple-500/[0.06]"
				>
					<span
						class="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-purple-500/15 text-purple-700 dark:text-purple-300"
					>
						<CodeIcon class="size-3.5" />
					</span>
					<div class="min-w-0">
						<div class="text-xs font-semibold text-foreground group-hover:text-purple-700 dark:group-hover:text-purple-300">
							Flash MicroZig Code
						</div>
						<div class="text-[11px] text-muted-foreground">
							Tweak thresholds or run the I2C Bus Scanner
						</div>
					</div>
				</button>

				<button
					type="button"
					onclick={() => launchExplorePage('dashboard')}
					class="group flex items-start gap-2.5 rounded-lg border border-border bg-background/80 p-2.5 text-left transition-colors hover:border-emerald-500/45 hover:bg-emerald-500/[0.06]"
				>
					<span
						class="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
					>
						<ActivityIcon class="size-3.5" />
					</span>
					<div class="min-w-0">
						<div class="text-xs font-semibold text-foreground group-hover:text-emerald-700 dark:group-hover:text-emerald-300">
							Sensor Dashboard
						</div>
						<div class="text-[11px] text-muted-foreground">
							View sparklines, dew point &amp; comfort score
						</div>
					</div>
				</button>
			</div>
		{/if}
	</div>
</Card.Root>
