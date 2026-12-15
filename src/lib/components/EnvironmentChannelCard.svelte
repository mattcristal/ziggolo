<script lang="ts">
	import GlossaryTerm from './GlossaryTerm.svelte';
	import type { TermId } from '$lib/data/glossary';
	import type { ChannelState } from '$lib/data/environmentChannels';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Slider } from '$lib/components/ui/slider/index.js';

	interface Props {
		title: string;
		term: TermId;
		sensorLabel: string;
		sensorBadgeClass: string;
		powered: boolean;
		activeState: ChannelState;
		states: ChannelState[];
		valueText: string;
		unitText: string;
		valueColorVar: string;
		sublabel: string;
		sublabelClass?: string;
		sliderMin: number;
		sliderMax: number;
		sliderStep: number;
		sliderValue: number;
		sliderAriaLabel: string;
		sliderAriaValueText?: string;
		sliderClass: string;
		scaleLeft: string;
		scaleCenter: string;
		scaleRight: string;
		gridClass: string;
		onSliderChange: (val: number) => void;
		onSelectState: (targetValue: number) => void;
	}

	let {
		title,
		term,
		sensorLabel,
		sensorBadgeClass,
		powered,
		activeState,
		states,
		valueText,
		unitText,
		valueColorVar,
		sublabel,
		sublabelClass = 'text-muted-foreground',
		sliderMin,
		sliderMax,
		sliderStep,
		sliderValue,
		sliderAriaLabel,
		sliderAriaValueText,
		sliderClass,
		scaleLeft,
		scaleCenter,
		scaleRight,
		gridClass,
		onSliderChange,
		onSelectState,
	}: Props = $props();

	let ActiveIcon = $derived(activeState.icon);
</script>

<Card.Root class="relative gap-5 overflow-hidden py-5 transition-colors">
	<div
		class="pointer-events-none absolute inset-0 opacity-60 transition-colors duration-350 dark:opacity-100"
		style:background-color={activeState.glowHex + '22'}
		style="mask-image: radial-gradient(circle at 0% 0%, black, transparent 58%);"
	></div>

	<Card.Content class="relative flex flex-col gap-5 px-5">
		<!-- Hero Header -->
		<div class="flex flex-wrap items-start justify-between gap-4">
			<div class="flex items-center gap-3.5">
				<div
					class="flex size-14 shrink-0 items-center justify-center rounded-2xl border shadow-sm transition-all duration-300 {activeState.medallionClass}"
					style="box-shadow: 0 0 22px -6px {activeState.glowHex}66;"
				>
					<ActiveIcon class="motion-enter size-7" />
				</div>

				<div class="space-y-1.5">
					<div class="flex flex-wrap items-center gap-2">
						<h3 class="text-base font-bold tracking-tight text-foreground sm:text-lg">
							<GlossaryTerm {term} label={title} />
						</h3>
						<Badge variant="outline" class="h-5 px-1.5 font-mono text-[10px] font-bold {sensorBadgeClass}">
							{sensorLabel}
						</Badge>
						{#if !powered}
							<Badge
								variant="outline"
								class="h-5 border-rose-500/40 bg-rose-500/10 px-1.5 font-mono text-[10px] font-semibold text-rose-700 dark:text-rose-300"
							>
								Unpowered
							</Badge>
						{/if}
					</div>

					<div class="flex flex-wrap items-center gap-2">
						<Badge
							variant="outline"
							class="h-5 gap-1 px-2 text-[11px] font-semibold {activeState.badgeClass}"
						>
							<ActiveIcon class="size-3" />
							<span>{activeState.label}</span>
						</Badge>
						<span class="text-xs text-muted-foreground">
							{activeState.description}
						</span>
					</div>
				</div>
			</div>

			<div class="ml-auto text-right">
				<div
					class="font-mono text-2xl font-bold tracking-tight tabular-nums sm:text-3xl"
					style:color={valueColorVar}
				>
					{valueText}<span class="ml-1 text-sm font-semibold opacity-80">{unitText}</span>
				</div>
				<div class="font-mono text-[11px] {sublabelClass}">
					{sublabel}
				</div>
			</div>
		</div>

		<!-- Tactile Slider -->
		<div class="space-y-2.5 pt-1">
			<Slider
				type="single"
				min={sliderMin}
				max={sliderMax}
				step={sliderStep}
				value={sliderValue}
				onValueChange={onSliderChange}
				aria-label={sliderAriaLabel}
				aria-valuetext={sliderAriaValueText}
				class="py-1 [&_[data-slot=slider-track]]:h-2.5 [&_[data-slot=slider-thumb]]:size-5 [&_[data-slot=slider-thumb]]:border-2 [&_[data-slot=slider-thumb]]:shadow-md {sliderClass}"
			/>
			<div class="flex justify-between font-mono text-[11px] text-muted-foreground">
				<span>{scaleLeft}</span>
				<span>{scaleCenter}</span>
				<span>{scaleRight}</span>
			</div>
		</div>

		<!-- Clickable State Tabs with Icons -->
		<div class="grid gap-2 {gridClass}">
			{#each states as st (st.id)}
				{@const StateIcon = st.icon}
				{@const active = activeState.id === st.id}
				<button
					type="button"
					aria-pressed={active}
					title="{st.label}: {st.description}"
					onclick={() => onSelectState(st.targetValue)}
					class="flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition-all {active
						? st.activeBtnClass
						: 'border-border/70 bg-muted/30 text-muted-foreground hover:border-border hover:bg-muted/65 hover:text-foreground'}"
				>
					<StateIcon
						class="size-[18px] shrink-0 transition-transform {active
							? `${st.activeIconClass} scale-110`
							: 'text-muted-foreground'}"
					/>
					<span class="w-full truncate text-[11px] font-semibold leading-tight">
						{st.shortLabel}
					</span>
					<span class="font-mono text-[10px] leading-none opacity-75">
						{st.targetLabel}
					</span>
				</button>
			{/each}
		</div>
	</Card.Content>
</Card.Root>
