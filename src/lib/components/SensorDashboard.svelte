<script lang="ts">
	import Thermometer from '@lucide/svelte/icons/thermometer';
	import Droplets from '@lucide/svelte/icons/droplets';
	import Gauge from '@lucide/svelte/icons/gauge';
	import Sun from '@lucide/svelte/icons/sun';
	import TrendingUp from '@lucide/svelte/icons/trending-up';
	import TrendingDown from '@lucide/svelte/icons/trending-down';
	import MoveRight from '@lucide/svelte/icons/move-right';
	import { sensorTrend } from './sensorTrend';
	import BoardJourney from './BoardJourney.svelte';
	import GlossaryTerm from './GlossaryTerm.svelte';
	import { useEngine } from '$lib/sim/context';
	const engine = useEngine();
	import {
		classifyLight,
		classifyPressure,
		computeAltitudeMeters,
		computeDewPointC,
	} from '$lib/sim/metrics';
	import SparklineChart from './SparklineChart.svelte';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import CopyButton from './CopyButton.svelte';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';

	interface Props {
		compact?: boolean;
	}

	let { compact = false }: Props = $props();

	let live = $derived(engine.serialConnected || engine.firmwareStatus === 'running');
	let scanning = $derived(!engine.serialConnected && engine.parsedConfig.mode === 'scan');
	let latest = $derived(engine.serialConnected || engine.latestCycle ? engine.latest : null);
	let samples = $derived(engine.history);

	let timestamps = $derived(samples.map((s) => s.timestamp));
	let limits = $derived(!engine.serialConnected && !scanning && engine.parsedConfig.mode !== 'comfort');
	let rule = $derived(engine.latestCycle?.result.decision.rule);
	let heat = $derived(engine.parsedConfig.tempWarnC);
	let dark = $derived(engine.parsedConfig.luxDarkThreshold);

	let dewPoint = $derived(
		latest?.temp_c != null && latest?.hum_pct != null
			? computeDewPointC(latest.temp_c, latest.hum_pct)
			: null
	);

	let altitude = $derived(
		latest?.press_hpa != null ? computeAltitudeMeters(latest.press_hpa) : null
	);

	const sensors = [
		{ field: 'temp_c', term: 'temperature', label: 'Temperature', icon: Thermometer, unit: '°C', tolerance: 0.2, color: 'var(--coral)' },
		{ field: 'hum_pct', term: 'humidity', label: 'Relative humidity', icon: Droplets, unit: '%', tolerance: 0.7, color: 'var(--blue)' },
		{ field: 'press_hpa', term: 'pressure', label: 'Air pressure', icon: Gauge, unit: 'hPa', tolerance: 0.2, color: 'var(--violet)' },
		{ field: 'lux', term: 'lux', label: 'Light', icon: Sun, unit: 'lx', tolerance: 2, color: 'var(--amber)' }
	] as const;

	function downloadCsv() {
		const csv = engine.exportCSV();
		const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `ziggolo-telemetry-${Date.now()}.csv`;
		a.click();
		URL.revokeObjectURL(url);
	}
</script>

<div class="flex flex-col gap-3.5 {compact ? 'p-3.5' : ''}">
	<!-- Header Bar -->
	{#if !compact}
		<header class="flex flex-wrap items-center justify-between gap-2.5">
			<div class="flex flex-wrap items-center gap-2">
				<Badge
					variant="outline"
					class="font-mono text-[11px] {engine.sourceMode === 'serial'
						? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
						: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300'}"
				>
					{engine.sourceMode === 'serial' ? 'Physical sensor readings' : 'Simulated sensor readings'}
				</Badge>
				<span class="font-mono text-xs text-muted-foreground">{samples.length} samples</span>
			</div>

			<div class="flex flex-wrap items-center gap-1.5">
				<BoardJourney />
				<CopyButton label="Copy JSON" disabled={!latest} text={() => JSON.stringify(latest, null, 2)} />
				<Button variant="outline" size="xs" onclick={downloadCsv} disabled={samples.length === 0}>
					<DownloadIcon class="size-3" />
					<span>Export CSV</span>
				</Button>
				<Button variant="ghost" size="xs" onclick={() => engine.clearHistory()}>
					<RotateCcwIcon class="size-3" />
					<span>Clear readings</span>
				</Button>
			</div>
		</header>
	{/if}

	{#if !live}
		<p role="status" class="motion-enter rounded-lg bg-muted p-3 text-sm">Showing past samples. {engine.usbConnected ? 'Run the program' : 'Turn on the virtual board'} to get new readings.</p>
	{:else if scanning}
		<p role="status" class="motion-enter rounded-lg bg-muted p-3 text-sm">The scanner finds sensor addresses. Choose Sensor Telemetry in the <a class="underline" href="#code">Code Editor</a> to measure the room.</p>
	{:else if engine.serialConnected && !latest}
		<p role="status" class="motion-enter rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
			Waiting for readings from your board. Check that it’s running the Ziggolo firmware and that the sensors are plugged in.
		</p>
	{/if}

	<div class="@container/sensors">
		<div class="sensors grid gap-4 @min-[34rem]/sensors:grid-cols-2 {compact ? '' : '@min-[62rem]/sensors:grid-cols-4'}">
			{#each sensors as sensor (sensor.field)}
				{@const light = sensor.field === 'lux'}
				{@const temperature = sensor.field === 'temp_c'}
				{@const value = latest?.[sensor.field]}
				{@const series = samples.map(sample => sample[sensor.field])}
				{@const trend = value != null ? sensorTrend(series, sensor.tolerance, light ? 0.02 : 0) : null}
				{@const address = light ? engine.bh1750Address : engine.bme280Address}
				{@const limit = !limits ? undefined : temperature && !engine.latestCycle?.lightOnly ? heat : light ? dark : undefined}
				{@const warning = limit != null && value != null && (temperature ? value >= limit : value < limit)}
				<Card.Root class="min-w-0">
					<Card.Content class="flex h-full flex-col gap-3">
						<div class="flex flex-wrap items-center justify-between gap-1">
							<h3 class="flex items-center gap-2 text-[15px] font-semibold">
								<sensor.icon class="size-5" color={sensor.color} aria-hidden="true" />
								<GlossaryTerm term={sensor.term} label={sensor.label} />
							</h3>
							{#if value != null}
								<span class="flex items-center gap-1.5 text-xs text-muted-foreground">
									<span class="size-1.5 rounded-full bg-emerald-500"></span>Live
								</span>
							{:else if latest && !scanning}
								<span class="text-xs text-red-700 dark:text-red-300">No reading</span>
							{:else}
								<span class="text-xs text-muted-foreground">{live && !scanning ? 'Waiting' : 'History'}</span>
							{/if}
						</div>
						<div class="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
							<div class="text-[2rem] leading-tight font-semibold tracking-tight text-slate-950 tabular-nums dark:text-slate-50">
								{value == null ? '—' : light ? Math.round(value).toLocaleString() : value.toFixed(1)}
								<span class="text-base font-medium tracking-normal text-muted-foreground">{sensor.unit}</span>
							</div>
							{#if trend}
								<span class="inline-flex items-center gap-1 text-[13px] text-muted-foreground">
									{#if trend === 'Rising'}<TrendingUp class="size-4" />
									{:else if trend === 'Falling'}<TrendingDown class="size-4" />
									{:else}<MoveRight class="size-4" />{/if}
									{trend}
								</span>
							{/if}
						</div>
						<SparklineChart
							values={series} {timestamps} color={sensor.color} unit={' ' + sensor.unit}
							height={compact ? 100 : 112} decimals={light ? 0 : 1}
							minSpan={light ? 0 : sensor.tolerance * 6} minBound={light ? 0 : undefined}
							threshold={limit == null ? undefined : {
								value: limit, label: temperature ? 'Heat warning' : 'Dark below', color: 'var(--warning-line)'
							}}
						/>
						{#if warning}
							<p role="status" class="text-[13px] leading-5 text-orange-800 dark:text-orange-300">
								{#if temperature}
									The temperature reached the warning level, so the color LED turns red.
								{:else if rule === 'heat'}
									The room is dark, but the heat warning takes priority. The color LED stays red.
								{:else}
									Light is below the limit, so the color LED turns purple.
								{/if}
							</p>
						{/if}
						<details class="mt-auto border-t pt-2 text-[13px] leading-5 text-muted-foreground">
							<summary class="cursor-pointer py-1 font-medium hover:text-foreground">
								{light ? 'BH1750' : 'BME280'} · Details<span class="sr-only"> for {sensor.label}</span>
							</summary>
							{#if !engine.serialConnected}
								<p>Sensor address <code>0x{address.toString(16).toUpperCase()}</code></p>
							{/if}
							{#if value != null && light}<p>{classifyLight(value).label}</p>{/if}
							{#if value != null && sensor.field === 'press_hpa'}<p>{classifyPressure(value)}</p>{/if}
							<p class="mt-1">The trend compares up to six recent readings. Small changes count as stable.</p>
							{#if limit != null}
								<p class="mt-1">{temperature ? 'At or above the limit, the color LED turns red.' : 'Below the limit, the color LED turns purple unless a heat warning takes priority.'}</p>
							{/if}
						</details>
					</Card.Content>
				</Card.Root>
			{/each}
		</div>
	</div>

	<dl class="flex flex-wrap gap-x-7 gap-y-2 rounded-xl bg-muted/50 px-4 py-3 text-[13px] tabular-nums">
		<div class="flex gap-2">
			<dt class="text-muted-foreground">Dew point</dt>
			<dd class="font-medium">{dewPoint !== null ? dewPoint.toFixed(1) + ' °C' : '—'}</dd>
		</div>
		<div class="flex gap-2">
			<dt class="text-muted-foreground">Estimated altitude</dt>
			<dd class="font-medium">{altitude !== null ? altitude.toFixed(0) + ' m' : '—'}</dd>
		</div>
		<div class="flex gap-2">
			<dt class="text-muted-foreground">NeoPixel GP21</dt>
			<dd class="flex items-center gap-1.5 font-mono">
				{#if latest?.neopixel}<span class="size-3 rounded-full ring-1 ring-border" style:background={latest.neopixel}></span>{/if}
				{latest?.neopixel?.toUpperCase() ?? '—'}
			</dd>
		</div>
	</dl>

	{#if !compact}
		<details>
			<summary class="cursor-pointer py-2 text-sm font-medium">Developer tools for live readings</summary>
			<Alert.Root
				class="border-amber-500/35 bg-amber-500/10 text-amber-950 dark:text-amber-200"
			>
				<SparklesIcon class="size-4 text-amber-600 dark:text-amber-400" />
				<Alert.Title class="text-xs font-semibold">Explore the data</Alert.Title>
				<Alert.Description class="text-xs leading-relaxed wrap-anywhere text-amber-900/90 dark:text-amber-200/90">
					Edit
					<code class="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[11px]">
						src/lib/components/SensorDashboard.svelte
					</code>
					to build your own charts, alerts, or 3D visualizations! Live telemetry is also broadcast via
					<code class="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[11px]">
						new BroadcastChannel('ziggolo-telemetry')
					</code>
					and exposed at
					<code class="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[11px]">
						window.__ziggolo.getLatest()
					</code>.
				</Alert.Description>
			</Alert.Root>
		</details>
	{/if}
</div>

<style>
	.sensors {
		--coral: #dc5042;
		--blue: #1971ca;
		--violet: #7c48cf;
		--amber: #b57400;
		--warning-line: #b44709;
	}
	:global(.dark) .sensors {
		--coral: #ff8879;
		--blue: #61b4ff;
		--violet: #b497ff;
		--amber: #ffbf46;
		--warning-line: #fdba74;
	}
</style>
