<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CheckIcon from '@lucide/svelte/icons/check';
	import LampDeskIcon from '@lucide/svelte/icons/lamp-desk';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import { Button } from '$lib/components/ui/button/index.js';
	import {
		formatLux,
		GUIDED_LIGHT_PRESETS,
		LIGHT_SLIDER_MAX,
		luxToSlider,
		MAX_ROOM_LUX,
		sliderToLux,
	} from '$lib/data/lightEnvironment';
	import { BH1750Emulator } from '$lib/sim/bh1750';
	import { engine } from '$lib/sim/engine.svelte';
	import { rgbToHex } from '$lib/sim/metrics';
	import { onboarding } from '$lib/stores/onboarding.svelte';

	let { onAdvance, onSkip }: { onAdvance: () => void; onSkip: () => void } = $props();

	const presetIcons = { dark: MoonIcon, office: LampDeskIcon, sun: SunIcon };
	const ledLabels: Record<string, string> = {
		'#000000': 'Off',
		'#6c63ff': 'Purple',
		'#10d694': 'Green',
		'#ff4444': 'Red',
		'#f43f5e': 'Red',
		'#f7a41d': 'Amber',
		'#008cff': 'Blue',
	};

	let reading = $derived(engine.lightExperimentReading);
	let previous = $derived(reading ? onboarding.previousLightReading : onboarding.lastLightReading);
	let threshold = $derived(engine.parsedConfig.luxDarkThreshold);
	let below = $derived(reading !== null && reading.sensorLux < reading.thresholdLux);
	let ledHex = $derived(rgbToHex(engine.neoPixel.r, engine.neoPixel.g, engine.neoPixel.b));
	let ledLabel = $derived(ledLabels[ledHex] ?? ledHex.toUpperCase());
	let canCross = $derived(threshold > 0 && threshold <= BH1750Emulator.rawToLux(0xff, 0xff));

	onMount(() => {
		engine.beginLightExperiment();
		return () => {
			engine.endLightExperiment();
			onboarding.resetLightExperiment();
		};
	});

	$effect(() => {
		const current = reading;
		untrack(() => onboarding.observeLight(current));
	});

	function missingReadingMessage(): string {
		if (engine.sourceMode === 'serial') return 'Disconnect your real board to use the virtual board.';
		if (!engine.usbConnected) return 'Turn on the board to take a reading.';
		if (!engine.cable1Connected) return 'Reconnect the light sensor cable to take a reading.';
		if (engine.firmwareStatus === 'bootloader') return 'Select Run to start the program.';
		if (engine.firmwareStatus === 'flashing') return 'Waiting for the program to start.';
		if (!engine.running) return 'Select Run to resume taking readings.';
		if (engine.bh1750Address !== engine.parsedConfig.bh1750Addr) {
			return 'Match the light sensor’s address to the address in the program.';
		}
		return 'Waiting for the light sensor to measure this brightness.';
	}

	function choosePreset(lux: number) {
		if (engine.env.lux === lux) return;
		engine.env.lux = lux;
		engine.refreshLightExperiment();
	}
</script>

{#snippet led(hex: string)}
	<span class="inline-flex items-center gap-2">
		<span class="size-3 rounded-full ring-1 ring-border" style:background-color={hex} aria-hidden="true"></span>
		{ledLabels[hex] ?? hex.toUpperCase()}
	</span>
{/snippet}

<div class="flex w-full max-w-5xl flex-col gap-4">
	<div class="flex flex-wrap gap-2" role="group" aria-label="Light presets">
		{#each GUIDED_LIGHT_PRESETS as preset (preset.id)}
			{@const Icon = presetIcons[preset.id]}
			<Button
				variant="outline"
				class="min-h-11 px-3 motion-reduce:transform-none motion-reduce:transition-none aria-pressed:border-amber-500 aria-pressed:bg-amber-500/15 dark:aria-pressed:border-amber-500 dark:aria-pressed:bg-amber-500/15"
				aria-pressed={engine.env.lux === preset.lux}
				onclick={() => choosePreset(preset.lux)}
			>
				<Icon aria-hidden="true" />
				<span>{preset.label}</span>
				<span class="text-xs text-muted-foreground">{formatLux(preset.lux)}</span>
			</Button>
		{/each}
	</div>

	<div class="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:gap-6">
		<div class="space-y-4 rounded-lg border border-border bg-background/70 p-3 sm:p-4">
			<div>
				<div class="flex flex-wrap justify-between gap-x-3 text-sm font-medium">
					<label for="experiment-brightness">Simulated room brightness</label>
					<span class="tabular-nums">{formatLux(engine.env.lux)}</span>
				</div>
				<input
					id="experiment-brightness"
					type="range"
					min="0"
					max={LIGHT_SLIDER_MAX}
					step="1"
					value={luxToSlider(engine.env.lux)}
					oninput={(event) => (engine.env.lux = sliderToLux(event.currentTarget.valueAsNumber))}
					onchange={() => engine.refreshLightExperiment()}
					aria-valuetext={formatLux(engine.env.lux)}
					class="block min-h-8 w-full cursor-pointer my-1 rounded-sm accent-amber-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring dark:accent-amber-500"
				/>
				<div class="flex justify-between text-xs text-muted-foreground" aria-hidden="true">
					<span>{formatLux(0)}</span>
					<span>{formatLux(MAX_ROOM_LUX)}</span>
				</div>
			</div>

			<ol class="grid grid-cols-2 gap-3 border-t border-border pt-3 sm:grid-cols-4" aria-label="From room brightness to LED color" role="list">
				<li class="relative space-y-0.5 sm:pr-5">
					<p class="text-xs text-muted-foreground">Room brightness</p>
					<p class="text-sm font-semibold tabular-nums">{formatLux(engine.env.lux)}</p>
					<ArrowRightIcon class="absolute top-2 right-0 hidden size-3.5 text-muted-foreground sm:block" aria-hidden="true" />
				</li>
				<li class="relative space-y-0.5 sm:pr-5">
					<p class="text-xs text-muted-foreground">Light sensor reading</p>
					<p class="text-sm font-semibold tabular-nums">{reading ? formatLux(reading.sensorLux) : 'No reading'}</p>
					<ArrowRightIcon class="absolute top-2 right-0 hidden size-3.5 text-muted-foreground sm:block" aria-hidden="true" />
				</li>
				<li class="relative space-y-0.5 sm:pr-5">
					<p class="text-xs text-muted-foreground">Program decision</p>
					<p class="text-sm font-semibold">{reading ? (below ? 'Below the limit' : 'At or above the limit') : 'Waiting for a reading'}</p>
					<ArrowRightIcon class="absolute top-2 right-0 hidden size-3.5 text-muted-foreground sm:block" aria-hidden="true" />
				</li>
				<li class="space-y-0.5">
					<p class="text-xs text-muted-foreground">Board LED</p>
					<p class="text-sm font-semibold">{@render led(ledHex)}</p>
				</li>
			</ol>

			<p class="text-sm leading-relaxed" aria-live="polite" aria-atomic="true">
				{#if reading}
					The sensor reads <strong>{formatLux(reading.sensorLux)}</strong>.
					That is {below ? 'below' : 'at or above'} the program’s limit of
					<strong>{formatLux(reading.thresholdLux)}</strong>, so the LED is {ledLabel.toLowerCase()}.
				{:else}
					{missingReadingMessage()}
				{/if}
			</p>
		</div>

		<table class="w-full text-left text-sm xl:mt-1">
			<caption class="pb-2 text-left font-semibold">Compare before and after</caption>
			<thead class="border-b border-border text-xs text-muted-foreground">
				<tr>
					<th class="pr-3 pb-2" scope="col"><span class="sr-only">Measurement</span></th>
					<th class="w-[28%] pr-3 pb-2" scope="col">Previous</th>
					<th class="w-[28%] pb-2" scope="col">Current</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-border">
				<tr>
					<th class="py-2 pr-3 font-medium" scope="row">Measured light</th>
					<td class="py-2 pr-3 tabular-nums">{previous ? formatLux(previous.sensorLux) : '—'}</td>
					<td class="py-2 tabular-nums">{reading ? formatLux(reading.sensorLux) : 'No reading'}</td>
				</tr>
				<tr>
					<th class="py-2 pr-3 font-medium" scope="row">Board LED</th>
					<td class="py-2 pr-3">{#if previous}{@render led(previous.ledHex)}{:else}—{/if}</td>
					<td class="py-2">{@render led(ledHex)}</td>
				</tr>
			</tbody>
		</table>
	</div>

	<div role="status" class="text-sm">
		{#if onboarding.lightTested}
			<p class="flex items-start gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
				<CheckIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
				Well done! You discovered how a sensor can control a light automatically.
			</p>
		{:else if !canCross}
			<p class="text-muted-foreground">This sensor can’t cross the limit of {formatLux(threshold)}. Change the limit in MicroZig Code or skip this experiment.</p>
		{:else if reading}
			<p class="text-muted-foreground">
				{below
					? 'Make the room brighter until the reading reaches or passes the limit.'
					: 'Dim the room until the sensor reads below the limit.'}
			</p>
		{/if}
	</div>

	<div class="flex flex-wrap items-center gap-2">
		<Button
			class="min-h-11 bg-amber-500 px-4 font-semibold text-zinc-950 hover:bg-amber-400 motion-reduce:transform-none motion-reduce:transition-none"
			disabled={!onboarding.lightTested}
			onclick={onAdvance}
		>
			Continue
			<ArrowRightIcon aria-hidden="true" />
		</Button>
		<Button variant="ghost" class="min-h-11 text-muted-foreground motion-reduce:transform-none motion-reduce:transition-none" onclick={onSkip}>
			Skip experiment
		</Button>
	</div>
</div>
