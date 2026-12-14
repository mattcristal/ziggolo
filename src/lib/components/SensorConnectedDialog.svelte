<script lang="ts">
	import GlossaryTerm from '$lib/components/GlossaryTerm.svelte';
	import { untrack } from 'svelte';
	import SensorInfoDialog from '$lib/components/SensorInfoDialog.svelte';
	import { getSensorConnectionReading } from '$lib/components/sensorConnectionReading';
	import { Button } from '$lib/components/ui/button/index.js';
	import { getLightState, LIGHT_STATES } from '$lib/data/environmentChannels';
	import { HARDWARE_DOC_MAP } from '$lib/data/hardwareDocs';
	import { HARDWARE_TOPIC_ICONS } from '$lib/data/hardwareIcons';
	import { formatLuxValue } from '$lib/data/lightEnvironment';
	import { SENSOR_LESSONS } from '$lib/data/sensorLessons';
	import { useEngine } from '$lib/sim/context';
	const engine = useEngine();
	import type { TelemetrySample } from '$lib/sim/types';
	import { onboarding, type SensorPopupId } from '$lib/stores/onboarding.svelte';
	import { docsDialog } from '$lib/stores/docsDialog.svelte';

	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import DropletsIcon from '@lucide/svelte/icons/droplets';
	import GaugeIcon from '@lucide/svelte/icons/gauge';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import ThermometerIcon from '@lucide/svelte/icons/thermometer';

	const weatherMetrics = [
		{
			term: 'temperature' as const,
			label: 'Temperature',
			description: 'How hot or cold the air is.',
			unit: '°C',
			digits: 1,
			icon: ThermometerIcon,
			accent: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
		},
		{
			term: 'humidity' as const,
			label: 'Humidity',
			description: 'How much moisture is in the air compared with what it can hold at that temperature.',
			unit: '%',
			digits: 0,
			icon: DropletsIcon,
			accent: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
		},
		{
			term: 'pressure' as const,
			label: 'Air pressure',
			description: 'The force of the air around us per unit area.',
			unit: 'hPa',
			digits: 1,
			icon: GaugeIcon,
			accent: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
		},
	];
	const brightnessComparisons: Record<string, string> = {
		'pitch-dark': 'Very little light',
		'dim-night': 'Similar to a dim room',
		indoor: 'Similar to a softly lit room',
		'bright-desk': 'Similar to a well-lit office',
		overcast: 'Similar to daylight near a window',
		'direct-sun': 'Similar to bright outdoor daylight',
	};
	const readingMessages = {
		disconnected: 'Sensor disconnected. Check the board’s power and the sensor cable.',
		unavailable: 'Reading unavailable. The board isn’t receiving measurements from this sensor right now.',
		loading: 'Waiting for the first reading…',
		live: 'Live reading',
	};

	let lastSensor = $state<SensorPopupId>('bh1750');
	let beforeSampling = $state.raw<TelemetrySample | null>(null);
	let open = $derived(onboarding.activePopup !== null);
	let sensor = $derived(onboarding.activePopup ?? lastSensor);
	let isLight = $derived(sensor === 'bh1750');
	let lesson = $derived(SENSOR_LESSONS[sensor]);
	let powered = $derived(isLight ? engine.bh1750Powered : engine.bme280Powered);
	let sampling = $derived(engine.sourceMode === 'virtual' && engine.running && engine.parsedConfig.mode !== 'scan');
	let reading = $derived(
		getSensorConnectionReading(sensor, { powered, sampling, latest: engine.latest, beforeSampling })
	);
	let lux = $derived(isLight ? reading.values?.[0] ?? null : null);
	let lightState = $derived(lux === null ? null : getLightState(lux));
	let brightnessLevel = $derived(lux && lightState ? LIGHT_STATES.indexOf(lightState) + 1 : 0);
	let address = $derived(isLight ? engine.bh1750Address : engine.bme280Address);

	$effect.pre(() => {
		const active = onboarding.activePopup;
		if (active) {
			lastSensor = active;
			if (powered && sampling) {
				// Ignore readings left over from before this connection or polling restart.
				beforeSampling = untrack(() => engine.latest);
			}
		}
	});

	function dismiss() {
		onboarding.activePopup = null;
	}

	function focusSetupHeading(event: Event) {
		const heading = document.getElementById('guided-setup-title');
		if (!docsDialog.isOpen && heading) {
			event.preventDefault();
			heading.focus();
		}
	}

	function openFullDocs() {
		const target = sensor;
		dismiss();
		docsDialog.open(target, 'overview', document.getElementById('guided-setup-title'), engine);
	}
</script>

<SensorInfoDialog
	{open}
	title={reading.status === 'disconnected' ? lesson.disconnectedTitle : lesson.title}
	description={lesson.description}
	action={lesson.action}
	icon={HARDWARE_TOPIC_ICONS[sensor].icon}
	accent={HARDWARE_DOC_MAP[sensor].accentClass}
	sections={lesson.sections}
	onDismiss={dismiss}
	onCloseAutoFocus={focusSetupHeading}
>
	{#snippet readings()}
		<p
			role="status"
			class={reading.status === 'live'
				? isLight ? 'sr-only' : 'text-sm font-semibold text-emerald-800 dark:text-emerald-300'
				: 'rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground'}
		>
			{reading.status === 'live' && !isLight ? 'Live readings' : readingMessages[reading.status]}
		</p>

		{#if isLight}
			{#if lux !== null && lightState}
				<div class="rounded-xl border border-amber-500/30 bg-linear-to-br from-amber-500/15 to-amber-500/3 p-4 sm:p-5">
					<p class="text-sm font-semibold text-amber-900 dark:text-amber-200">Live brightness</p>
					<p class="mt-1 flex flex-wrap items-baseline gap-x-2 tabular-nums">
						<span class="text-4xl leading-none font-bold tracking-tight sm:text-5xl">
							{formatLuxValue(lux)}
						</span>
						<span class="text-lg font-medium text-muted-foreground">lux</span>
					</p>
					<p class="mt-2 text-sm text-muted-foreground">{brightnessComparisons[lightState.id]}</p>

					<div class="mt-4 flex items-center gap-2 text-amber-800 dark:text-amber-300" aria-hidden="true">
						<MoonIcon class="size-4 shrink-0" />
						<div class="grid flex-1 grid-cols-6 gap-1">
							{#each LIGHT_STATES as level, index (level.id)}
								<span class="h-2 rounded-full {index < brightnessLevel ? 'bg-amber-500' : 'bg-amber-600/15 dark:bg-amber-300/15'}"></span>
							{/each}
						</div>
						<SunIcon class="size-4 shrink-0" />
					</div>
				</div>
			{/if}
		{:else}
			<dl aria-label="Weather measurements" class="grid gap-2 min-[600px]:grid-cols-3">
				{#each weatherMetrics as metric, index (metric.label)}
					{@const value = reading.values?.[index]}
					<div class="grid grid-cols-[auto_1fr] items-start gap-x-2.5 gap-y-1 rounded-xl border border-border bg-card p-3 min-[600px]:grid-cols-1 min-[600px]:gap-y-2">
						<dt class="contents">
							<span class="row-span-2 flex size-8 items-center justify-center rounded-lg min-[600px]:row-span-1 {metric.accent}">
								<metric.icon class="size-4" />
							</span>
							<span class="text-sm font-semibold"><GlossaryTerm term={metric.term} label={metric.label} /></span>
						</dt>
						<dd class="min-w-0">
							{#if value != null}
								<p class="flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
									<span class="text-2xl leading-tight font-bold tracking-tight">{value.toFixed(metric.digits)}</span>
									<span class="text-sm font-medium text-muted-foreground">{metric.unit}</span>
								</p>
							{:else}
								<p class="text-sm text-muted-foreground">
									{reading.status === 'loading' ? 'Waiting…' : 'Unavailable'}
								</p>
							{/if}
							<p class="mt-1 text-sm leading-relaxed text-muted-foreground">{metric.description}</p>
						</dd>
					</div>
				{/each}
			</dl>
		{/if}
	{/snippet}

	{#snippet technicalDetails()}
		<dl class="space-y-2">
			<div>
				<dt class="font-semibold text-foreground">Current I2C address</dt>
				<dd class="font-mono">0x{address.toString(16).toUpperCase()}</dd>
			</div>
			{#each lesson.technical as item (item.label)}
				<div>
					<dt class="font-semibold text-foreground">{item.label}</dt>
					<dd>{item.description}</dd>
				</div>
			{/each}
		</dl>
		<Button variant="outline" class="mt-3 min-h-10 whitespace-normal" onclick={openFullDocs}>
			<BookOpenIcon />
			Read full sensor documentation
		</Button>
	{/snippet}
</SensorInfoDialog>
