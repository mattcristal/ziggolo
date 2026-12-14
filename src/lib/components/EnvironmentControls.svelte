<script lang="ts">
	import GlossaryTerm from '$lib/components/GlossaryTerm.svelte';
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
	import * as Card from '$lib/components/ui/card/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Label } from '$lib/components/ui/label/index.js';

	import AudioWaveformIcon from '@lucide/svelte/icons/audio-waveform';
	import ActivityIcon from '@lucide/svelte/icons/activity';
	import GaugeIcon from '@lucide/svelte/icons/gauge';

	let { feedback }: { feedback?: Snippet } = $props();
	const fields = ['lux', 'tempC', 'humPct', 'pressHpa'] as const;
	let channel = $state<number | null>(null);
	function adjust(field: typeof fields[number], value: number) {
		channel = fields.indexOf(field);
		engine.env[field] = value;
	}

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
</script>

<div class="flex flex-col gap-4">
	<!-- TOP BAR: SIMULATOR CONTROLS & SCENARIO PRESETS -->
	<Card.Root>
		<Card.Header class="flex flex-row flex-wrap items-center justify-between gap-3">
			<div class="space-y-0.5">
				<Card.Title class="text-sm font-semibold tracking-tight">Scenario Presets &amp; Signal Generators</Card.Title>
				<Card.Description class="text-xs">
					Change the light reaching the <GlossaryTerm term="bh1750" /> or the air around the <GlossaryTerm term="bme280" />.
				</Card.Description>
			</div>

			<div class="flex flex-wrap items-center gap-2.5">
				<div
					class="flex items-center gap-2 rounded-full border px-3 py-1.5 transition-colors {engine.env
						.dynamicWave
						? 'border-emerald-500/40 bg-emerald-500/10'
						: 'border-border bg-muted/50'}"
				>
					<AudioWaveformIcon
						class="size-3.5 {engine.env.dynamicWave
							? 'text-emerald-600 dark:text-emerald-400'
							: 'text-muted-foreground'}"
					/>
					<Switch onclick={() => channel = null} id="env-live-wave" size="sm" bind:checked={engine.env.dynamicWave} />
					<Label
						for="env-live-wave"
						class="cursor-pointer text-xs font-medium {engine.env.dynamicWave
							? 'text-emerald-700 dark:text-emerald-400'
							: 'text-muted-foreground'}"
					>
						Live Wave
					</Label>
				</div>

				<div
					class="flex items-center gap-2 rounded-full border px-3 py-1.5 transition-colors {engine.env
						.noiseEnabled
						? 'border-emerald-500/40 bg-emerald-500/10'
						: 'border-border bg-muted/50'}"
				>
					<ActivityIcon
						class="size-3.5 {engine.env.noiseEnabled
							? 'text-emerald-600 dark:text-emerald-400'
							: 'text-muted-foreground'}"
					/>
					<Switch onclick={() => channel = null} id="env-noise" size="sm" bind:checked={engine.env.noiseEnabled} />
					<Label
						for="env-noise"
						class="cursor-pointer text-xs font-medium {engine.env.noiseEnabled
							? 'text-emerald-700 dark:text-emerald-400'
							: 'text-muted-foreground'}"
					>
						Sensor Noise
					</Label>
				</div>
			</div>
		</Card.Header>

		<Card.Content>
			<div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
				{#each ENVIRONMENT_PRESETS as preset (preset.id)}
					{@const visual = PRESET_VISUALS[preset.id]}
					{@const PresetIcon = visual?.icon ?? GaugeIcon}
					{@const active = isPresetActive(preset)}
					<button
						type="button"
						title={preset.description}
						aria-pressed={active}
						onclick={() => { channel = null; engine.applyPreset(preset); }}
						class="group flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all {active
							? 'border-amber-500/55 bg-amber-500/10 shadow-xs ring-1 ring-amber-500/25'
							: 'border-border/80 bg-muted/30 hover:border-amber-500/40 hover:bg-muted/65'}"
					>
						<span
							class="flex size-9 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105 {visual?.iconBoxClass ??
								'bg-muted text-foreground'}"
						>
							<PresetIcon class="size-4" />
						</span>
						<div class="min-w-0 flex-1">
							<div class="truncate text-xs font-semibold text-foreground">
								{preset.label}
							</div>
							<div class="truncate font-mono text-[10px] text-muted-foreground">
								{formatLux(preset.lux)} · {preset.tempC.toFixed(0)}°C
							</div>
						</div>
					</button>
				{/each}
			</div>
		</Card.Content>
	</Card.Root>

	<!-- Keep the live region mounted while positioning it after the active row. -->
	<div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
		<div
			class="col-span-full row-start-[var(--single)] empty:hidden has-[[role=status]:empty]:-mb-4 xl:row-start-[var(--double)]"
			style:--single={channel === null ? 1 : channel + 2}
			style:--double={channel === null ? 1 : Math.floor(channel / 2) + 2}
		>
			{@render feedback?.()}
		</div>
		<EnvironmentChannelCard
			title="Ambient Light"
			term="lux"
			sensorLabel="BH1750 · {bh1750Hex}"
			sensorBadgeClass="border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300"
			powered={engine.bh1750Powered}
			activeState={activeLightState}
			states={LIGHT_STATES}
			valueText={formatLuxValue(engine.env.lux)}
			unitText="lux"
			valueColorVar="var(--telemetry-lux)"
			sublabel={isDarkAlert
				? `Dark trigger active (< ${formatLux(engine.parsedConfig.luxDarkThreshold)})`
				: `Dark trigger < ${formatLux(engine.parsedConfig.luxDarkThreshold)}`}
			sublabelClass={isDarkAlert
				? 'font-semibold text-indigo-600 dark:text-indigo-400'
				: 'text-muted-foreground'}
			sliderMin={0}
			sliderMax={LIGHT_SLIDER_MAX}
			sliderStep={1}
			sliderValue={luxSlider}
			sliderAriaLabel="Simulated room brightness"
			sliderAriaValueText={formatLux(engine.env.lux)}
			sliderClass="[&_[data-slot=slider-range]]:bg-amber-500 [&_[data-slot=slider-thumb]]:border-amber-500"
			scaleLeft={formatLux(0)}
			scaleCenter="Finer steps in dim light"
			scaleRight={formatLux(MAX_ROOM_LUX)}
			gridClass="grid-cols-3 sm:grid-cols-6"
			onSliderChange={(position) => adjust('lux', sliderToLux(position))}
			onSelectState={(v) => adjust('lux', v)}
		/>

		<EnvironmentChannelCard
			title="Temperature"
			term="temperature"
			sensorLabel="BME280 · {bme280Hex}"
			sensorBadgeClass="border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
			powered={engine.bme280Powered}
			activeState={activeTempState}
			states={TEMP_STATES}
			valueText={engine.env.tempC.toFixed(1)}
			unitText="°C"
			valueColorVar="var(--telemetry-temp)"
			sublabel={isTempWarn
				? `Warn active (≥ ${engine.parsedConfig.tempWarnC} °C)`
				: `Warn threshold ≥ ${engine.parsedConfig.tempWarnC} °C`}
			sublabelClass={isTempWarn
				? 'font-semibold text-rose-600 dark:text-rose-400'
				: 'text-muted-foreground'}
			sliderMin={-10}
			sliderMax={55}
			sliderStep={0.1}
			sliderValue={engine.env.tempC}
			sliderAriaLabel="Temperature Celsius"
			sliderClass="[&_[data-slot=slider-range]]:bg-rose-500 [&_[data-slot=slider-thumb]]:border-rose-500"
			scaleLeft="-10 °C"
			scaleCenter="Bosch MEMS thermal die"
			scaleRight="55 °C"
			gridClass="grid-cols-3 sm:grid-cols-6"
			onSliderChange={(v) => adjust('tempC', v)}
			onSelectState={(v) => adjust('tempC', v)}
		/>

		<EnvironmentChannelCard
			title="Relative Humidity"
			term="humidity"
			sensorLabel="BME280 · {bme280Hex}"
			sensorBadgeClass="border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
			powered={engine.bme280Powered}
			activeState={activeHumidityState}
			states={HUMIDITY_STATES}
			valueText={engine.env.humPct.toFixed(1)}
			unitText="%RH"
			valueColorVar="var(--telemetry-hum)"
			sublabel={`Dew point ${dewPointC.toFixed(1)} °C`}
			sliderMin={0}
			sliderMax={100}
			sliderStep={0.5}
			sliderValue={engine.env.humPct}
			sliderAriaLabel="Relative Humidity Percent"
			sliderClass="[&_[data-slot=slider-range]]:bg-sky-500 [&_[data-slot=slider-thumb]]:border-sky-500"
			scaleLeft="0 %RH"
			scaleCenter="Capacitive hygrometer element"
			scaleRight="100 %RH"
			gridClass="grid-cols-2 sm:grid-cols-5"
			onSliderChange={(v) => adjust('humPct', v)}
			onSelectState={(v) => adjust('humPct', v)}
		/>

		<EnvironmentChannelCard
			title="Barometric Pressure"
			term="pressure"
			sensorLabel="BME280 · {bme280Hex}"
			sensorBadgeClass="border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
			powered={engine.bme280Powered}
			activeState={activePressureState}
			states={PRESSURE_STATES}
			valueText={engine.env.pressHpa.toFixed(1)}
			unitText="hPa"
			valueColorVar="var(--telemetry-press)"
			sublabel={`Est. alt ${estAltitudeM >= 0 ? '+' : ''}${estAltitudeM.toFixed(1)} m`}
			sliderMin={950}
			sliderMax={1050}
			sliderStep={0.2}
			sliderValue={engine.env.pressHpa}
			sliderAriaLabel="Barometric Pressure hPa"
			sliderClass="[&_[data-slot=slider-range]]:bg-purple-500 [&_[data-slot=slider-thumb]]:border-purple-500"
			scaleLeft="950 hPa"
			scaleCenter="1013.25 hPa sea-level ref"
			scaleRight="1050 hPa"
			gridClass="grid-cols-2 sm:grid-cols-4"
			onSliderChange={(v) => adjust('pressHpa', v)}
			onSelectState={(v) => adjust('pressHpa', v)}
		/>
	</div>
</div>
