<script lang="ts">
	import ChipLab from './ChipLab.svelte';
	import MqttLab from './MqttLab.svelte';
	import type { Outcome } from '$lib/learning/labs';
	import { useEngine } from '$lib/sim/context';
	import { measuredGap, channels, configureRoom, roomLimits, configureWarning, warningLimits } from '$lib/learning/activities';
	import type { OnboardingStepId } from '$lib/data/onboardingSteps';
	import type { Step } from '$lib/learning/types';
	import { onboarding } from '$lib/stores/onboarding.svelte';
	import { Button } from '../ui/button';
	import HardwareWorkbench from '../HardwareWorkbench.svelte';
	import LightExperiment from '../LightExperiment.svelte';
	import SensorConnectedDialog from '../SensorConnectedDialog.svelte';

	let { step, outcome = $bindable(), inside }: { step: Step; outcome: Outcome; inside: boolean } = $props();
	const e = useEngine();
	let panel = $derived(step.panel);
	let s = $derived(e.usbConnected ? e.latest : null);
	let guided: OnboardingStepId | undefined = $derived(!e.usbConnected ? 'power_usb' : !e.cable1Connected && panel !== 'board' ? 'connect_bh1750'
		: panel === 'lamp' ? undefined : panel === 'light' ? 'try_light' : panel !== 'board' && !e.cable2Connected ? 'connect_bme280' : undefined);
	const colors: Record<string, string> = { '#6c63ff': 'Purple', '#10d694': 'Green', '#ff4444': 'Red', '#f43f5e': 'Pink' };
	function sample(action: () => void) {
		action();
		e.sampleEnvironment();
	}
</script>

{#if step.lab === 'mqtt'}
	<MqttLab bind:session={outcome.mqtt} />
{:else if step.lab}
	<ChipLab lab={step.lab} bind:outcome />
{:else if panel === 'timing' || panel === 'trace'}
	<div class="mb-5 flex flex-wrap gap-4 rounded-xl bg-muted/60 p-4 text-sm tabular-nums">
		<span>Program interval · {e.parsedConfig.pollIntervalMs} ms</span>
		{#if panel === 'timing'}
			<span>Last measured gap · {measuredGap(e) == null ? 'Waiting for next reading…' : measuredGap(e) + ' ms'}</span>
			<span>Clock cycles at 150 MHz in this interval · {e.parsedConfig.pollIntervalMs * 0.15} million</span>
		{:else if s}
			<span>Brightness · {s.lux} lux</span>
			<span>Threshold · {e.parsedConfig.luxDarkThreshold} lux</span>
			<span>LED · {colors[s.neopixel ?? '']}</span>
		{/if}
	</div>
{/if}
{#if panel && ['board','light','weather','room','lamp','thermometer'].includes(panel)}
	<div inert={!step.goal}>
		<HardwareWorkbench variant="learn" guidedStep={step.goal ? guided : undefined} />
	</div>
	{#if step.goal}
		<div class="my-3 flex flex-wrap gap-2">
			{#if !e.usbConnected}
				<Button onclick={() => e.powerOn()}>Turn on the board</Button>
			{:else if e.bootloaderMode || !e.running}
				<Button onclick={() => e.flashAndRun()}>Run the program</Button>
			{:else if e.bh1750AddrHigh || e.bme280SdoHigh}
				<Button onclick={() => sample(() => { e.bh1750AddrHigh = false; e.bme280SdoHigh = false; })}>Restore sensor addresses</Button>
			{:else if panel !== 'board'}
				{#if !e.cable1Connected}
					<Button onclick={() => sample(() => e.toggleCable1())}>Connect the light sensor</Button>
				{:else if panel !== 'light' && panel !== 'lamp' && !e.cable2Connected && step.goal !== 'missing'}
					<Button onclick={() => sample(() => e.toggleCable2())}>Connect the weather sensor</Button>
				{:else if step.goal === 'missing' && e.cable2Connected}
					<Button onclick={() => sample(() => e.toggleCable2())}>Disconnect the weather sensor</Button>
				{:else if panel === 'light' || panel === 'weather'}
					<Button variant="outline" onclick={() => onboarding.activePopup = panel === 'light' ? 'bh1750' : 'bme280'}>See a live reading</Button>
				{/if}
			{/if}
		</div>
		<SensorConnectedDialog />
	{/if}
{/if}
{#if step.goal === 'warning' && e.bme280Powered}
	<div class="my-3 flex flex-wrap gap-2">
		{#each warningLimits as limit}
			<Button variant="outline" aria-pressed={e.parsedConfig.tempWarnC === limit} onclick={() => configureWarning(e, limit)}>Warn at {limit} °C</Button>
		{/each}
	</div>
{:else if (step.goal === 'configure' && e.bme280Powered) || (step.goal === 'lamp' && e.bh1750Powered)}
	<p class="text-sm">Choose when the room should count as dark. This updates the virtual program.</p>
	<div class="mt-3 flex flex-wrap gap-2">
		{#each roomLimits as limit}
			<Button variant="outline" aria-pressed={e.parsedConfig.luxDarkThreshold === limit} onclick={() => configureRoom(e, limit)}>Below {limit} lux</Button>
		{/each}
	</div>
{/if}
{#if panel === 'light' && e.bh1750Powered}
	<LightExperiment sliderOnly={step.phase === 'Apply'} />
{:else if panel === 'editor'}
	<div class="overflow-x-auto">
		{#await import('../MicroZigEditor.svelte')}
			<p role="status" class="p-4">Loading code editor…</p>
		{:then { default: MicroZigEditor }}
			<MicroZigEditor guided />
		{:catch}
			<p role="alert" class="p-4">The code editor could not load. Check your connection and reload the page.</p>
		{/await}
	</div>
{:else if panel && ['weather','chart','room','bus','lamp','thermometer'].includes(panel) &&
	(panel === 'lamp' ? e.bh1750Powered : e.bme280Powered) && step.goal && !['repair','missing','configure','lamp','warning'].includes(step.goal)}
	<div class="my-4 grid gap-4 sm:grid-cols-2">
		{#each channels as [field, label, min, max, unit]}
			{#if panel === 'lamp' ? field === 'lux' : panel === 'thermometer' ? field === 'tempC' : panel === 'weather' ? field !== 'lux' : panel === 'chart' ? field === 'tempC' : field === 'lux' || field === 'tempC'}
				<label class="text-sm font-medium">{label} · {e.env[field]} {unit}
					<input type="range" class="block h-10 w-full accent-amber-600" {min} {max} value={e.env[field]}
						oninput={event => { e.env[field] = event.currentTarget.valueAsNumber; e.sampleEnvironment(); }} />
				</label>
			{/if}
		{/each}
	</div>
{/if}
{#if !inside && ((panel && panel !== 'light') || (step.phase === 'Observe' && !step.question))}
	<div class="my-4 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl bg-muted/60 p-4 text-sm font-medium tabular-nums">
		{#if !e.running || !s}
			{e.firmwareStatus === 'flashing' ? 'Starting program…' : 'Waiting for the board'}
		{:else}
			<span class="flex items-center gap-2"><span class="size-3 rounded-full" style:background={s.neopixel}></span>Color LED · {colors[s.neopixel ?? ''] ?? s.neopixel}</span>
			{#if panel === 'board'}
				<span>Red LED · {e.redLedOn ? 'On' : 'Off'}</span>
			{:else}
				<span>{s.lux == null ? 'No light reading' : s.lux.toFixed(1) + ' lux'}</span>
				{#if s.temp_c != null}
					<span>{s.temp_c.toFixed(1)} °C</span><span>{s.hum_pct?.toFixed(1)} %</span><span>{s.press_hpa?.toFixed(1)} hPa</span>
				{:else if panel && panel !== 'lamp'}<span>No weather readings</span>{/if}
				{#if panel === 'thermometer' || panel === 'room'}<span>Heat warning · {e.parsedConfig.tempWarnC} °C</span>{/if}
				{#if panel === 'lamp' || panel === 'editor' || panel === 'room' || panel === 'dashboard' || (!panel && s.press_hpa == null)}<span>Light threshold · {e.parsedConfig.luxDarkThreshold} lux</span>{/if}
			{/if}
		{/if}
	</div>
{/if}
{#if panel === 'bus'}
	<ul class="space-y-2 text-sm">
		{#each e.i2cLog.filter(t => t.rxBytes.length && t.ack).slice(0, 4) as t}
			<li>#{t.id} · Board received {t.rxBytes.length} bytes from {t.address === 35 ? 'light' : 'weather'} sensor · 0x{t.address.toString(16)}</li>
		{/each}
	</ul>
{:else if panel === 'dashboard' || panel === 'chart'}
	{#await import('../SensorDashboard.svelte')}
		<p role="status" class="p-4">Loading dashboard…</p>
	{:then { default: SensorDashboard }}
		<SensorDashboard compact />
	{:catch}
		<p role="alert" class="p-4">The dashboard could not load. Check your connection and reload the page.</p>
	{/await}
{/if}
