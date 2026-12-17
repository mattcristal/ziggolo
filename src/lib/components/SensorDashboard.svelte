<script lang="ts">
	import BoardJourney from './BoardJourney.svelte';
	import GlossaryTerm from './GlossaryTerm.svelte';
	import { useEngine } from '$lib/sim/context';
	const engine = useEngine();
	import {
		classifyLight,
		classifyPressure,
		computeAltitudeMeters,
		computeDewPointC,
		computeWorkspaceComfort,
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

	let tempSeries = $derived(samples.map((s) => s.temp_c));
	let humSeries = $derived(samples.map((s) => s.hum_pct));
	let pressSeries = $derived(samples.map((s) => s.press_hpa));
	let luxSeries = $derived(samples.map((s) => s.lux));
	let timestamps = $derived(samples.map((s) => s.timestamp));

	let displayTemp = $derived(latest?.temp_c ?? null);

	let dewPoint = $derived(
		latest?.temp_c != null && latest?.hum_pct != null
			? computeDewPointC(latest.temp_c, latest.hum_pct)
			: null
	);

	let altitude = $derived(
		latest?.press_hpa != null ? computeAltitudeMeters(latest.press_hpa) : null
	);

	let lightInfo = $derived(
		latest?.lux != null ? classifyLight(latest.lux) : { label: 'Offline', color: '#64748b' }
	);

	let comfort = $derived(
		computeWorkspaceComfort(
			latest?.temp_c ?? null,
			latest?.hum_pct ?? null,
			latest?.lux ?? null
		)
	);

	let comfortTone = $derived(
		!comfort ? { ring: 'border-border', badge: '' } : comfort.score >= 80
			? {
					ring: 'border-emerald-500 shadow-emerald-500/20',
					badge: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
				}
			: comfort.score >= 55
				? {
						ring: 'border-amber-500 shadow-amber-500/20',
						badge: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
					}
				: {
						ring: 'border-rose-500 shadow-rose-500/20',
						badge: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300',
					}
	);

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

	<!-- Comfort Hero Card -->
	<Card.Root size="sm">
		<Card.Content class="flex flex-wrap items-center gap-4 py-1">
			<div
				class="flex size-16 shrink-0 flex-col items-center justify-center rounded-full border-[3px] bg-muted/40 shadow-md {comfortTone.ring}"
			>
				<span class="font-mono text-xl font-bold leading-none">{comfort?.score ?? '—'}</span>
				<span class="font-mono text-[10px] text-muted-foreground">/100</span>
			</div>

			<div class="min-w-[170px] flex-1">
				<div class="flex flex-wrap items-center gap-2">
					<span class="text-sm font-semibold">Estimated workspace comfort</span>
					{#if comfort}
						<Badge variant="outline" class="font-mono text-[11px] {comfortTone.badge}">
							{comfort.label}
						</Badge>
					{/if}
				</div>
				<p class="mt-1 text-xs text-muted-foreground">{comfort ? comfort.reasons.join(' · ') : 'Needs temperature, humidity and light readings.'}</p>
			</div>

			<div class="flex flex-wrap gap-2">
				<div class="flex min-w-[96px] flex-col gap-0.5 rounded-lg border border-border bg-muted/40 px-3 py-2">
					<span class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
						Dew Point
					</span>
					<span class="font-mono text-xs font-semibold text-foreground">
						{dewPoint !== null ? `${dewPoint.toFixed(1)} °C` : '—'}
					</span>
				</div>

				<div class="flex min-w-[96px] flex-col gap-0.5 rounded-lg border border-border bg-muted/40 px-3 py-2">
					<span class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
						Est. Altitude
					</span>
					<span class="font-mono text-xs font-semibold text-foreground">
						{altitude !== null ? `${altitude.toFixed(0)} m` : '—'}
					</span>
				</div>

				<div class="flex min-w-[116px] flex-col gap-0.5 rounded-lg border border-border bg-muted/40 px-3 py-2">
					<span class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
						NeoPixel GP21
					</span>
					<span class="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
						{#if latest?.neopixel}
							<span
								class="inline-block size-2.5 rounded-full ring-1 ring-border"
								style:background={latest.neopixel}
							></span>
						{/if}
						{latest?.neopixel?.toUpperCase() ?? '—'}
					</span>
				</div>
			</div>
		</Card.Content>
	</Card.Root>

	<!-- 4 Live Sensor Cards -->
	<div
		class="grid grid-cols-1 gap-3 sm:grid-cols-2 {compact ? '' : 'xl:grid-cols-4'}"
	>
		<!-- Temperature (BME280) -->
		<Card.Root size="sm">
			<Card.Content class="flex flex-col gap-2">
				<div class="flex items-start justify-between gap-2">
					<div class="space-y-1">
						<Badge
							variant="outline"
							class="h-4 border-emerald-500/35 bg-emerald-500/15 px-1.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300"
						>
							BME280{#if !engine.serialConnected} · 0x{engine.bme280Address.toString(16).toUpperCase()}{/if}
						</Badge>
						<h3 class="text-xs font-semibold text-muted-foreground"><GlossaryTerm term="temperature" label="Temperature" /></h3>
					</div>
					<span
						class="mt-1 size-2 rounded-full transition-colors duration-250 {latest?.bme280_ok
							? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)]'
							: 'bg-rose-500'}"
					></span>
				</div>
				<div
					class="font-mono text-3xl font-bold tracking-tight"
					style:color="var(--telemetry-temp)"
				>
					{displayTemp !== null ? displayTemp.toFixed(1) : '—'}
					<span class="ml-0.5 text-sm font-medium text-muted-foreground">°C</span>
				</div>
				<SparklineChart
					values={tempSeries}
					{timestamps}
					color="var(--telemetry-temp)"
					unit="°C"
					decimals={1}
					threshold={engine.serialConnected || scanning || engine.parsedConfig.mode === 'comfort' ? undefined : {
						value: engine.parsedConfig.tempWarnC,
						label: `WARN ${engine.parsedConfig.tempWarnC}°C`,
						color: '#f43f5e',
					}}
				/>
			</Card.Content>
		</Card.Root>

		<!-- Humidity (BME280) -->
		<Card.Root size="sm">
			<Card.Content class="flex flex-col gap-2">
				<div class="flex items-start justify-between gap-2">
					<div class="space-y-1">
						<Badge
							variant="outline"
							class="h-4 border-emerald-500/35 bg-emerald-500/15 px-1.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300"
						>
							BME280{#if !engine.serialConnected} · 0x{engine.bme280Address.toString(16).toUpperCase()}{/if}
						</Badge>
						<h3 class="text-xs font-semibold text-muted-foreground"><GlossaryTerm term="humidity" label="Relative humidity" /></h3>
					</div>
					<span
						class="mt-1 size-2 rounded-full transition-colors duration-250 {latest?.bme280_ok
							? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)]'
							: 'bg-rose-500'}"
					></span>
				</div>
				<div
					class="font-mono text-3xl font-bold tracking-tight"
					style:color="var(--telemetry-hum)"
				>
					{latest?.hum_pct != null ? latest.hum_pct.toFixed(1) : '—'}
					<span class="ml-0.5 text-sm font-medium text-muted-foreground">%RH</span>
				</div>
				<SparklineChart
					values={humSeries}
					{timestamps}
					color="var(--telemetry-hum)"
					unit="%"
					minBound={0}
					maxBound={100}
					decimals={1}
				/>
			</Card.Content>
		</Card.Root>

		<!-- Pressure (BME280) -->
		<Card.Root size="sm">
			<Card.Content class="flex flex-col gap-2">
				<div class="flex items-start justify-between gap-2">
					<div class="space-y-1">
						<Badge
							variant="outline"
							class="h-4 border-emerald-500/35 bg-emerald-500/15 px-1.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300"
						>
							BME280{#if !engine.serialConnected} · 0x{engine.bme280Address.toString(16).toUpperCase()}{/if}
						</Badge>
						<h3 class="text-xs font-semibold text-muted-foreground"><GlossaryTerm term="pressure" label="Air pressure" /></h3>
					</div>
					<span class="font-mono text-[11px] text-muted-foreground">
						{latest?.press_hpa != null ? classifyPressure(latest.press_hpa) : 'Offline'}
					</span>
				</div>
				<div
					class="font-mono text-3xl font-bold tracking-tight"
					style:color="var(--telemetry-press)"
				>
					{latest?.press_hpa != null ? latest.press_hpa.toFixed(1) : '—'}
					<span class="ml-0.5 text-sm font-medium text-muted-foreground">hPa</span>
				</div>
				<SparklineChart
					values={pressSeries}
					{timestamps}
					color="var(--telemetry-press)"
					unit=" hPa"
					decimals={1}
				/>
			</Card.Content>
		</Card.Root>

		<!-- Ambient Light (BH1750) -->
		<Card.Root size="sm">
			<Card.Content class="flex flex-col gap-2">
				<div class="flex items-start justify-between gap-2">
					<div class="space-y-1">
						<Badge
							variant="outline"
							class="h-4 border-amber-500/35 bg-amber-500/15 px-1.5 font-mono text-[10px] font-bold text-amber-700 dark:text-amber-300"
						>
							BH1750{#if !engine.serialConnected} · 0x{engine.bh1750Address.toString(16).toUpperCase()}{/if}
						</Badge>
						<h3 class="text-xs font-semibold text-muted-foreground"><GlossaryTerm term="lux" label="Light" /></h3>
					</div>
					<span class="font-mono text-[11px] font-medium text-muted-foreground">
						{lightInfo.label}
					</span>
				</div>
				<div
					class="font-mono text-3xl font-bold tracking-tight"
					style:color="var(--telemetry-lux)"
				>
					{latest?.lux != null ? Math.round(latest.lux).toLocaleString() : '—'}
					<span class="ml-0.5 text-sm font-medium text-muted-foreground">lx</span>
				</div>
				<SparklineChart
					values={luxSeries}
					{timestamps}
					color="var(--telemetry-lux)"
					unit=" lx"
					minBound={0}
					decimals={0}
					threshold={engine.serialConnected || scanning || engine.parsedConfig.mode === 'comfort' ? undefined : {
						value: engine.parsedConfig.luxDarkThreshold,
						label: `DARK ${engine.parsedConfig.luxDarkThreshold}lx`,
						color: '#818cf8',
					}}
				/>
			</Card.Content>
		</Card.Root>
	</div>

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
