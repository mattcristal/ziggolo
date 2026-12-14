<script lang="ts">
	import { engine } from '$lib/sim/engine.svelte';
	import { ENVIRONMENT_PRESETS } from '$lib/sim/presets';
	import { PRESET_VISUALS } from '$lib/data/environmentChannels';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import GaugeIcon from '@lucide/svelte/icons/gauge';
	import AudioWaveformIcon from '@lucide/svelte/icons/audio-waveform';

	interface Props {
		idPrefix?: string;
		guided?: boolean;
	}

	let { idPrefix = 'quick', guided = false }: Props = $props();

	function isPresetActive(preset: (typeof ENVIRONMENT_PRESETS)[number]): boolean {
		return (
			Math.abs(engine.env.lux - preset.lux) < 2 &&
			Math.abs(engine.env.tempC - preset.tempC) < 0.15 &&
			Math.abs(engine.env.humPct - preset.humPct) < 0.6 &&
			Math.abs(engine.env.pressHpa - preset.pressHpa) < 0.3
		);
	}
</script>

<Card.Root size="sm">
	<Card.Content class="flex flex-wrap items-center justify-between gap-3 py-1">
		<div class="flex flex-wrap items-center gap-3">
			<span class="text-xs font-semibold text-foreground">{guided ? 'Try an environment' : 'Quick Environment'}</span>
			{#if !guided}
			<div
				class="flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition-colors {engine.env
					.dynamicWave
					? 'border-emerald-500/40 bg-emerald-500/10'
					: 'border-border bg-muted/40'}"
			>
				<AudioWaveformIcon
					class="size-3 {engine.env.dynamicWave
						? 'text-emerald-600 dark:text-emerald-400'
						: 'text-muted-foreground'}"
				/>
				<Switch
					id="{idPrefix}-live-wave"
					size="sm"
					bind:checked={engine.env.dynamicWave}
				/>
				<Label
					for="{idPrefix}-live-wave"
					class="cursor-pointer text-[11px] font-medium {engine.env.dynamicWave
						? 'text-emerald-700 dark:text-emerald-400'
						: 'text-muted-foreground'}"
				>
					Live Wave
				</Label>
			</div>
			{/if}
		</div>

		<div class="flex flex-wrap gap-1.5">
			{#each ENVIRONMENT_PRESETS.slice(0, guided ? 2 : undefined) as preset (preset.id)}
				{@const visual = PRESET_VISUALS[preset.id]}
				{@const PresetIcon = visual?.icon ?? GaugeIcon}
				{@const active = isPresetActive(preset)}
				<button
					type="button"
					aria-pressed={active}
					title={preset.description}
					onclick={() => engine.applyPreset(preset)}
					class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all {guided ? 'min-h-11' : ''} {active
						? 'border-amber-500/55 bg-amber-500/12 text-foreground shadow-2xs ring-1 ring-amber-500/25'
						: 'border-border bg-card text-muted-foreground hover:border-amber-500/40 hover:bg-muted/60 hover:text-foreground'}"
				>
					<span
						class="flex size-4 shrink-0 items-center justify-center rounded {visual?.iconBoxClass ??
							'bg-muted text-foreground'}"
					>
						<PresetIcon class="size-3" />
					</span>
					<span>{preset.label}</span>
				</button>
			{/each}
		</div>
	</Card.Content>
</Card.Root>
