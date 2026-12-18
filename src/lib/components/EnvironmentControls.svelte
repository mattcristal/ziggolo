<script lang="ts">
	import { sensors } from '$lib/data/sensors';
	import type { Snippet } from 'svelte';
	import { engine } from '$lib/sim/engine.svelte';
	import { ENVIRONMENT_PRESETS } from '$lib/sim/presets';
	import { computeAltitudeMeters, computeDewPointC } from '$lib/sim/metrics';
	import { formatLux, formatLuxValue, LIGHT_SLIDER_MAX, luxToSlider, MAX_ROOM_LUX, sliderToLux } from '$lib/data/lightEnvironment';
	import {
		HUMIDITY_STATES,
		LIGHT_STATES,
		PRESET_VISUALS,
		PRESSURE_STATES,
		TEMP_STATES,
		getHumidityState,
		getLightState,
		getPressureState,
		getTempState,
	} from '$lib/data/environmentChannels';
	import EnvironmentChannelCard from '$lib/components/EnvironmentChannelCard.svelte';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Label } from '$lib/components/ui/label/index.js';

	import GaugeIcon from '@lucide/svelte/icons/gauge';

	let { feedback }: { feedback?: Snippet } = $props();
	let channel = $state<number | null>(null);

	let activeLightState = $derived(getLightState(engine.env.lux));
	let activeTempState = $derived(getTempState(engine.env.tempC));
	let activeHumidityState = $derived(getHumidityState(engine.env.humPct));
	let activePressureState = $derived(getPressureState(engine.env.pressHpa));

	let dewPointC = $derived(computeDewPointC(engine.env.tempC, engine.env.humPct));
	let estAltitudeM = $derived(computeAltitudeMeters(engine.env.pressHpa));

	let isDarkAlert = $derived(engine.env.lux < engine.parsedConfig.luxDarkThreshold);
	let isTempWarn = $derived(engine.env.tempC >= engine.parsedConfig.tempWarnC);

	let bh1750Hex = $derived(
		'0x' + engine.bh1750Address.toString(16).toUpperCase().padStart(2, '0')
	);
	let bme280Hex = $derived(
		'0x' + engine.bme280Address.toString(16).toUpperCase().padStart(2, '0')
	);

	let luxSlider = $derived(luxToSlider(engine.env.lux));

	function isPresetActive(preset: (typeof ENVIRONMENT_PRESETS)[number]): boolean {
		return (
			Math.abs(engine.env.lux - preset.lux) < 2 &&
			Math.abs(engine.env.tempC - preset.tempC) < 0.15 &&
			Math.abs(engine.env.humPct - preset.humPct) < 0.6 &&
			Math.abs(engine.env.pressHpa - preset.pressHpa) < 0.3
		);
	}

	const controls = $derived({
		tempC: {
			states: TEMP_STATES, activeState: activeTempState,
			min: -10, max: 55, step: 0.1, grid: 'grid-cols-3 @min-[26rem]:grid-cols-6',
			note: `Heat warning at ${engine.parsedConfig.tempWarnC} °C`, alert: isTempWarn
		},
		humPct: {
			states: HUMIDITY_STATES, activeState: activeHumidityState,
			min: 0, max: 100, step: 0.5, grid: 'grid-cols-3 @min-[23rem]:grid-cols-5',
			note: `Dew point ${dewPointC.toFixed(1)} °C`, alert: false
		},
		pressHpa: {
			states: PRESSURE_STATES, activeState: activePressureState,
			min: 950, max: 1050, step: 0.2, grid: 'grid-cols-2 @min-[23rem]:grid-cols-4',
			note: `Estimated altitude ${estAltitudeM.toFixed(1)} m`, alert: false
		},
		lux: {
			states: LIGHT_STATES, activeState: activeLightState,
			min: 0, max: LIGHT_SLIDER_MAX, step: 1, grid: 'grid-cols-3 @min-[29rem]:grid-cols-6',
			note: `Dark below ${formatLux(engine.parsedConfig.luxDarkThreshold)}`, alert: isDarkAlert
		}
	});
</script>

<div class="flex flex-col gap-4">
	<section class="@container space-y-3" aria-labelledby="room-presets">
		<div>
			<h2 id="room-presets" class="text-[15px] font-semibold">Room presets</h2>
			<p class="text-sm text-muted-foreground">Choose a room or move a slider. Check Dashboard to see what the sensors measure.</p>
		</div>
		<div class="grid grid-cols-2 gap-2 @min-[31rem]:grid-cols-3 @min-[60rem]:grid-cols-6">
			{#each ENVIRONMENT_PRESETS as preset (preset.id)}
				{@const visual = PRESET_VISUALS[preset.id]}
				{@const PresetIcon = visual?.icon ?? GaugeIcon}
				{@const active = isPresetActive(preset)}
				<button
					type="button"
					title={preset.description}
					aria-pressed={active}
					onclick={() => { channel = null; engine.applyPreset(preset); }}
					class="group flex flex-col items-center gap-2 rounded-xl border p-2 text-center transition-colors @min-[35rem]:flex-row @min-[35rem]:text-left {active
						? 'border-amber-500/55 bg-amber-500/10 shadow-xs ring-1 ring-amber-500/25'
						: 'border-border/80 bg-card hover:border-amber-500/40 hover:bg-muted/65'}"
				>
					<span
						class="flex size-7 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105 {visual?.iconBoxClass ??
							'bg-muted text-foreground'}"
					>
						<PresetIcon class="size-4" />
					</span>
					<div class="min-w-0">
						<div class="text-[13px] font-semibold text-foreground">
							{preset.label}
						</div>
						<div class="text-xs tabular-nums text-muted-foreground">
							{formatLux(preset.lux)} · {preset.tempC.toFixed(1)}°C
						</div>
					</div>
				</button>
			{/each}
		</div>
	</section>

	<!-- Keep the live region mounted while positioning it after the active row. -->
	<div class="sensor-palette grid grid-cols-1 gap-4 xl:grid-cols-2">
		<div
			class="col-span-full row-start-[var(--single)] empty:hidden has-[[role=status]:empty]:-mb-4 xl:row-start-[var(--double)]"
			style:--single={channel === null ? 1 : channel + 2}
			style:--double={channel === null ? 1 : Math.floor(channel / 2) + 2}
		>
			{@render feedback?.()}
		</div>
		{#each sensors as sensor, index (sensor.setting)}
			{@const key = sensor.setting}
			{@const light = key === 'lux'}
			<EnvironmentChannelCard
				{sensor}
				{...controls[key]}
				address={light ? bh1750Hex : bme280Hex}
				powered={light ? engine.bh1750Powered : engine.bme280Powered}
				valueText={light ? formatLuxValue(engine.env.lux) : engine.env[key].toFixed(1)}
				sliderValue={light ? luxSlider : engine.env[key]}
				scaleMax={light ? MAX_ROOM_LUX : controls[key].max}
				onAdjust={(value) => {
					channel = index;
					engine.env[key] = value;
				}}
			/>
		{/each}
	</div>

	<details class="text-sm">
		<summary class="cursor-pointer py-2 font-medium">Advanced simulation settings</summary>
		<div class="grid gap-4 rounded-xl bg-muted/50 p-4 sm:grid-cols-2">
			<div class="space-y-1">
				<div class="flex items-center gap-2">
					<Switch onclick={() => channel = null} id="env-live-wave" aria-describedby="wave-help" bind:checked={engine.env.dynamicWave} />
					<Label for="env-live-wave">Live Wave</Label>
				</div>
				<p id="wave-help" class="text-[13px] text-muted-foreground">Readings rise and fall in a repeating pattern around your settings.</p>
			</div>
			<div class="space-y-1">
				<div class="flex items-center gap-2">
					<Switch onclick={() => channel = null} id="env-noise" aria-describedby="noise-help" bind:checked={engine.env.noiseEnabled} />
					<Label for="env-noise">Sensor Noise</Label>
				</div>
				<p id="noise-help" class="text-[13px] text-muted-foreground">Small random changes mimic the variation in real sensor readings.</p>
			</div>
		</div>
	</details>
</div>
