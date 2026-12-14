<script lang="ts">
	import { tick } from 'svelte';
	import { ONBOARDING_STEPS } from '$lib/data/onboardingSteps';
	import { engine } from '$lib/sim/engine.svelte';
	import { rgbToHex } from '$lib/sim/metrics';
	import { onboarding } from '$lib/stores/onboarding.svelte';
	import type { PageTab } from './SidebarNav.svelte';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Button } from '$lib/components/ui/button/index.js';

	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CableIcon from '@lucide/svelte/icons/cable';
	import CheckIcon from '@lucide/svelte/icons/check';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import LampDeskIcon from '@lucide/svelte/icons/lamp-desk';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import PlugIcon from '@lucide/svelte/icons/plug';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import SunIcon from '@lucide/svelte/icons/sun';

	interface Props {
		onNavigate?: (page: PageTab, consoleTab?: 'serial' | 'i2c') => void;
	}

	let { onNavigate }: Props = $props();

	const lightPresets = [
		{ label: 'Dark room', lux: 25, icon: MoonIcon },
		{ label: 'Office', lux: 640, icon: LampDeskIcon },
		{ label: 'Sunshine', lux: 15000, icon: SunIcon },
	];
	const primaryClass =
		'min-h-11 whitespace-normal bg-amber-500 px-4 font-semibold text-zinc-950 hover:bg-amber-400';
	const stepActions = {
		power_usb: { label: 'Turn on the board', icon: PlugIcon, run: () => engine.powerOn() },
		connect_bh1750: {
			label: 'Connect the light sensor',
			icon: CableIcon,
			run: () => connectSensor('light'),
		},
		connect_bme280: {
			label: 'Connect the weather sensor',
			icon: CableIcon,
			run: () => connectSensor('weather'),
		},
		explore: {
			label: 'Explore the environment',
			icon: ArrowRightIcon,
			run: () => launchExplorePage('environment'),
		},
	};

	let currentMeta = $derived(onboarding.currentMeta);
	let currentAction = $derived(onboarding.step === 'try_light' ? null : stepActions[onboarding.step]);
	let neoHex = $derived(rgbToHex(engine.neoPixel.r, engine.neoPixel.g, engine.neoPixel.b));
	let heading = $state<HTMLHeadingElement>();

	function setQuickLux(lux: number) {
		engine.env.lux = lux;
		onboarding.markLightTested();
	}

	function connectSensor(sensor: 'light' | 'weather') {
		if (!engine.usbConnected) engine.powerOn();
		if (!engine.cable1Connected) engine.toggleCable1();
		if (sensor === 'weather' && !engine.cable2Connected) engine.toggleCable2();
	}

	function launchExplorePage(page: PageTab, consoleTab?: 'serial' | 'i2c') {
		onboarding.finish();
		onNavigate?.(page, consoleTab);
	}

	async function advanceSetup(action: () => void) {
		action();
		await tick();
		if (!onboarding.activePopup) heading?.focus();
	}
</script>

<Card.Root
	class="gap-0 border-amber-500/35 bg-linear-to-br from-amber-500/8 via-card to-card py-0 shadow-xs"
	role="region"
	aria-labelledby="guided-setup-title"
>
	<div class="border-b border-border/80 px-4 pt-3 pb-4 sm:px-6">
		<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
			<p class="text-sm font-semibold text-amber-900 dark:text-amber-300" aria-live="polite">
				Step {currentMeta.number} of {ONBOARDING_STEPS.length}
			</p>

			<div class="flex flex-wrap items-center">
				{#if onboarding.step !== 'power_usb'}
					<Button
						variant="ghost"
						class="min-h-9 text-muted-foreground"
						onclick={() => advanceSetup(() => onboarding.restart(engine))}
					>
						<RotateCcwIcon />
						Restart setup
					</Button>
				{/if}
				<Button
					variant="ghost"
					class="min-h-9 text-muted-foreground"
					onclick={() => onboarding.skipAndPowerAll(engine)}
				>
					Skip setup
				</Button>
			</div>
		</div>

		<ol class="mt-2 grid grid-cols-5 gap-1.5 sm:gap-3" aria-label="Setup progress" role="list">
			{#each ONBOARDING_STEPS as step (step.id)}
				{@const done = step.number < currentMeta.number}
				{@const active = step.id === currentMeta.id}
				<li aria-current={active ? 'step' : undefined}>
					<div
						class="h-1.5 rounded-full {active
							? 'bg-amber-500'
							: done
								? 'bg-amber-500/55'
								: 'bg-border'}"
					></div>
					<div class="mt-2 hidden items-baseline gap-1.5 text-xs md:flex {active
						? 'font-semibold text-foreground'
						: 'text-muted-foreground'}">
						{#if done}
							<CheckIcon class="size-3 shrink-0 self-center" aria-hidden="true" />
						{/if}
						{step.shortLabel}
					</div>
					<span class="sr-only">
						<span class="md:hidden">{step.shortLabel}</span>{done ? ', completed' : ''}
					</span>
				</li>
			{/each}
		</ol>
	</div>

	<div class="flex flex-col items-start gap-4 px-4 py-5 sm:px-6 sm:py-6">
		<div class="max-w-[62ch]" aria-live="polite">
			<h2
				id="guided-setup-title"
				bind:this={heading}
				tabindex="-1"
				class="text-xl leading-tight font-bold tracking-tight sm:text-2xl"
			>
				{currentMeta.title}
			</h2>
			<p class="mt-2 text-base leading-relaxed text-muted-foreground">
				{currentMeta.instruction}
			</p>
		</div>

		{#if onboarding.step === 'try_light'}
			<div class="flex w-full max-w-[62ch] flex-col gap-3">
				<div class="flex flex-wrap gap-2" role="group" aria-label="Light presets">
					{#each lightPresets as preset (preset.lux)}
						{@const selected = engine.env.lux === preset.lux}
						{@const suggested = !onboarding.lightTested && preset.lux === 25}
						<Button
							variant={suggested ? 'default' : 'outline'}
							class="min-h-11 px-3 {suggested ? primaryClass : selected
								? 'border-amber-500 bg-amber-500/15 text-foreground hover:bg-amber-500/20 dark:border-amber-500 dark:bg-amber-500/15 dark:hover:bg-amber-500/20'
								: ''}"
							aria-pressed={selected}
							onclick={() => setQuickLux(preset.lux)}
						>
							<preset.icon />
							{preset.label}
						</Button>
					{/each}
				</div>

				<div class="space-y-2 rounded-lg border border-border bg-background/70 p-3">
					<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
						<p>
							<span class="text-muted-foreground">Room brightness</span>
							<strong class="ml-1 font-semibold tabular-nums">
								{Math.round(engine.env.lux).toLocaleString()} lux
							</strong>
						</p>
						<span class="inline-flex items-center gap-2 text-muted-foreground">
							<span
								class="size-3 rounded-full ring-1 ring-border"
								style:background-color={neoHex}
								aria-hidden="true"
							></span>
							Board light
							<span class="sr-only">{neoHex === '#000000' ? 'off' : 'on'}</span>
						</span>
					</div>
					<input
						type="range"
						min="0"
						max="2000"
						step="10"
						value={Math.min(2000, engine.env.lux)}
						oninput={(event) => setQuickLux(event.currentTarget.valueAsNumber)}
						aria-label="Room brightness in lux"
						class="block min-h-6 w-full cursor-pointer accent-amber-600 dark:accent-amber-500"
					/>
				</div>

				<Button
					variant={onboarding.lightTested ? 'default' : 'outline'}
					class={onboarding.lightTested ? 'self-start ' + primaryClass : 'min-h-11 self-start'}
					onclick={() => advanceSetup(() => onboarding.advanceFromLightTest())}
				>
					Continue
					<ArrowRightIcon />
				</Button>
			</div>
		{:else if currentAction}
			<Button class={primaryClass} onclick={currentAction.run}>
				{#if onboarding.step === 'explore'}
					{currentAction.label}
					<currentAction.icon />
				{:else}
					<currentAction.icon />
					{currentAction.label}
				{/if}
			</Button>
		{/if}

		{#key currentMeta.id}
			<details class="group w-full max-w-[62ch] text-sm">
				<summary class="flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-sm py-1 font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
					<ChevronDownIcon class="size-4 group-open:rotate-180" />
					{currentMeta.technicalDetail ? 'Technical details' : 'More ways to explore'}
				</summary>
				{#if currentMeta.technicalDetail}
					<p class="mt-2 leading-relaxed text-muted-foreground">{currentMeta.technicalDetail}</p>
				{:else}
					<div class="mt-2 flex flex-wrap gap-2">
						<Button variant="outline" onclick={() => onboarding.finish()}>Stay at the workbench</Button>
						<Button variant="outline" onclick={() => launchExplorePage('dashboard')}>Sensor dashboard</Button>
						<Button variant="outline" onclick={() => launchExplorePage('code')}>MicroZig code</Button>
						<Button variant="outline" onclick={() => launchExplorePage('console', 'i2c')}>I2C traffic</Button>
					</div>
				{/if}
			</details>
		{/key}
	</div>
</Card.Root>
