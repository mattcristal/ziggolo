<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import LightScale from './learning/LightScale.svelte';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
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
	import { useEngine } from '$lib/sim/context';
	const engine = useEngine();
	import { rgbToHex } from '$lib/sim/metrics';
	import { OnboardingStore } from '$lib/stores/onboarding.svelte';

	let { sliderOnly = false }: { sliderOnly?: boolean } = $props();
	const onboarding = new OnboardingStore();
	onboarding.started = true;
	onboarding.step = 'try_light';
	const presetIcons = { dark: MoonIcon, office: LampDeskIcon, sun: SunIcon };
	const ledLabels: Record<string, string> = {
		'#000000': 'Off',
		'#6c63ff': 'Purple',
		'#10d694': 'Green',
		'#ff4444': 'Red',
		'#f43f5e': 'Pink',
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
			onboarding.pauseLightExperiment();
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
		<span class="size-3 rounded-full transition-colors duration-350 ring-1 ring-border" style:background-color={hex} aria-hidden="true"></span>
		{ledLabels[hex] ?? hex.toUpperCase()}
	</span>
{/snippet}

<div class="flex w-full max-w-5xl flex-col gap-4">
	{#if !sliderOnly}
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

	{/if}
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

			<LightScale limit={threshold} measured={reading?.sensorLux ?? null} />

			{#key reading?.roomLux}
				<ol class:trace={!!reading} class="grid grid-cols-2 gap-3 border-t border-border pt-3 sm:grid-cols-4" aria-label="From room brightness to LED color" role="list">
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
			{/key}

			<p class="text-sm leading-relaxed">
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

	<div class="text-sm">
		{#if !canCross}
			<p class="text-muted-foreground">This sensor can’t cross the limit of {formatLux(threshold)}. Change the limit in the Code Editor or skip this experiment.</p>
		{/if}
	</div>

</div>
<style>
	@media (prefers-reduced-motion: no-preference) {
		.trace li {
			border-radius: .375rem;
			animation: follow 400ms ease-out;
		}
		.trace li:nth-child(2) { animation-delay: 150ms; }
		.trace li:nth-child(3) { animation-delay: 300ms; }
		.trace li:nth-child(4) { animation-delay: 450ms; }
	}
	@keyframes follow {
		30% { background-color: #f59e0b26; box-shadow: 0 0 0 4px #f59e0b26; }
	}
</style>
