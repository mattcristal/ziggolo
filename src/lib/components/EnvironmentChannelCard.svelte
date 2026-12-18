<script lang="ts">
	import GlossaryTerm from './GlossaryTerm.svelte';
	import type { sensors } from '$lib/data/sensors';
	import type { ChannelState } from '$lib/data/environmentChannels';
	import { sliderToLux } from '$lib/data/lightEnvironment';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Slider } from '$lib/components/ui/slider/index.js';

	interface Props {
		sensor: typeof sensors[number];
		address: string;
		powered: boolean;
		activeState: ChannelState;
		states: ChannelState[];
		valueText: string;
		note: string;
		alert: boolean;
		min: number;
		max: number;
		step: number;
		sliderValue: number;
		scaleMax: number;
		grid: string;
		onAdjust: (value: number) => void;
	}

	let {
		sensor, address, powered, activeState, states, valueText, note, alert,
		min, max, step, sliderValue, scaleMax, grid, onAdjust
	}: Props = $props();

	let light = $derived(sensor.setting === 'lux');
</script>

<Card.Root class="min-w-0">
	<Card.Content class="flex h-full flex-col gap-3 @container">
		<div class="flex flex-wrap items-center justify-between gap-1">
			<h3 class="flex items-center gap-2 text-[15px] font-semibold">
				<sensor.icon class="size-5" color={sensor.color} aria-hidden="true" />
				<GlossaryTerm term={sensor.term} label={sensor.label} />
			</h3>
			{#if !powered}
				<span class="text-xs text-red-700 dark:text-red-300">Unpowered</span>
			{:else}
				<span class="text-[13px] text-muted-foreground">{activeState.label}</span>
			{/if}
		</div>
		<div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
			<div class="text-[2rem] leading-tight font-semibold tracking-tight text-slate-950 tabular-nums dark:text-slate-50">
				{valueText}
				<span class="text-base font-medium tracking-normal text-muted-foreground">{sensor.unit}</span>
			</div>
			<span class="text-[13px] {alert ? 'font-medium text-orange-800 dark:text-orange-300' : 'text-muted-foreground'}">
				{note}
			</span>
		</div>
		<div style:--channel={sensor.color}>
			<Slider
				type="single"
				{min} {max} {step}
				value={sliderValue}
				onValueChange={(position) => onAdjust(light ? sliderToLux(position) : position)}
				aria-label={sensor.label}
				aria-valuetext="{valueText} {sensor.unit}"
				class="py-2 [&_[data-slot=slider-track]]:h-2 [&_[data-slot=slider-thumb]]:size-5 [&_[data-slot=slider-thumb]]:border-2 [&_[data-slot=slider-range]]:bg-(--channel) [&_[data-slot=slider-thumb]]:border-(--channel)"
			/>
			<div class="mt-1 flex justify-between text-xs text-muted-foreground tabular-nums">
				<span>{min} {sensor.unit}</span>
				<span>{scaleMax.toLocaleString()} {sensor.unit}</span>
			</div>
		</div>
		<div class="grid gap-1.5 {grid}">
			{#each states as state (state.id)}
				{@const active = activeState.id === state.id}
				<button
					type="button"
					aria-pressed={active}
					title="{state.label} · {state.description}"
					onclick={() => onAdjust(state.targetValue)}
					class="flex flex-col items-center justify-center gap-1 rounded-lg border px-1 py-2 text-center text-xs transition-colors {active
						? state.activeBtnClass
						: 'border-transparent bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'}"
				>
					<state.icon class="size-4 {active ? state.activeIconClass : ''}" />
					<span class="font-semibold">{state.shortLabel}</span>
					<span class="tabular-nums">{state.targetLabel}</span>
				</button>
			{/each}
		</div>
		<details class="mt-auto border-t pt-2 text-[13px] leading-5 text-muted-foreground">
			<summary class="cursor-pointer py-1 font-medium hover:text-foreground">
				{light ? 'BH1750' : 'BME280'} · Details<span class="sr-only"> for {sensor.label}</span>
			</summary>
			<p>{activeState.description}</p>
			{#if light}
				<p>The slider uses smaller steps in dim light.</p>
			{:else if sensor.setting === 'pressHpa'}
				<p>Estimated altitude uses a sea-level pressure of 1013.25 hPa.</p>
			{/if}
			<p><GlossaryTerm term={light ? 'bh1750' : 'bme280'} /> sensor address <code>{address}</code></p>
		</details>
	</Card.Content>
</Card.Root>
