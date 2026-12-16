<script lang="ts">
	import { engine } from '$lib/sim/engine.svelte';
	import { boardReadings } from '$lib/data/boardSetup';
	import { Button } from '../ui/button';

	let { now, ready }: { now: number; ready: boolean } = $props();
	let sample = $derived(engine.latest);
	let reading = $derived(boardReadings(sample, now));
	let light = $derived(reading?.light ?? null);
	let weather = $derived(reading?.weather ?? null);
	let baseline = $state<number | null>(null);
	let measurements = $derived([
		['Light', light, 'lux'],
		['Temperature', weather, '°C'],
		['Humidity', weather == null ? null : sample?.hum_pct, '%'],
		['Pressure', weather == null ? null : sample?.press_hpa, 'hPa'],
	] as const);
	$effect(() => {
		if (!ready) baseline = null;
	});
</script>

<div class="mt-6 rounded-2xl bg-[#141c2b] p-5 text-slate-50 sm:p-8">
	<p role="status" class="font-medium text-amber-300">
		{#if ready}Both sensors are sending data over USB
		{:else if !reading}USB connected · Waiting for data
		{:else if reading.stale}Data paused · No new reading for five seconds
		{:else if measurements.some(([,value]) => value == null)}USB connected · Some readings are missing
		{:else}Checking for a second reading…{/if}
	</p>
	<dl class="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-4">
		{#each measurements as [name, value, unit]}
			<div>
				<dt class="text-sm text-slate-300">{name}</dt>
				<dd class="mt-1 text-xl font-semibold tabular-nums sm:text-3xl">{value == null ? '—' : value.toFixed(1)} <span class="text-sm font-normal text-slate-300">{unit}</span></dd>
			</div>
		{/each}
	</dl>
</div>

{#if ready}
	<h2 class="mt-7 text-xl font-semibold">Can you make the light reading fall?</h2>
	<p class="my-3 max-w-prose leading-relaxed">Leave the light sensor uncovered and save its reading here. Then shade it with your hand for a few seconds. Watch the lux value above.</p>
	<div class="flex flex-wrap items-center gap-4">
		<Button class="ziggolo-primary min-h-11" onclick={() => baseline = light}>{baseline == null ? 'Save uncovered reading' : 'Measure again'}</Button>
		{#if baseline != null && light != null}
			<p class="tabular-nums">Uncovered · {baseline.toFixed(1)} lux</p>
			<p>{light < baseline ? 'Less light is reaching the sensor. Uncover it and watch the reading rise.' : 'Try blocking more light. The number drops when less light reaches the sensor.'}</p>
		{/if}
	</div>
	<div class="mt-6 flex flex-wrap gap-3">
		<Button variant="outline" href="#dashboard">View charts and export CSV</Button>
		<Button variant="outline" href="#console">See USB messages</Button>
	</div>
	<details class="mt-5 max-w-prose text-sm leading-relaxed">
		<summary class="cursor-pointer font-semibold">How did these numbers get here?</summary>
		<p class="mt-3">The chip asks each sensor for a reading over the shared wires, called I2C. It keeps the numbers in working memory (RAM), selects a color and sends a line of text over USB. Your browser matches each label to a value.</p>
		<p class="mt-3">Here are four fields from the latest report. Look for the same names in Messages.</p>
		<code class="my-2 block rounded-lg bg-muted p-3 break-all">{JSON.stringify({ lux: light, temp_c: weather, hum_pct: sample?.hum_pct, press_hpa: sample?.press_hpa })}</code>
		<p>The supplied Zig program repeats this sequence roughly every 800 milliseconds. That’s why you can move your hand and see a new number without restarting the board.</p>
	</details>
{:else}
	<p class="my-5 max-w-prose leading-relaxed">
		{#if !reading || reading.stale}
			If no data arrives, check for the blinking red light. Disconnect and select the board’s port again. Make sure you installed the sensor program.
		{:else if light == null || weather == null || sample?.hum_pct == null || sample.press_hpa == null}
			Disconnect and unplug the Feather before checking cables.
			{#if light == null && weather == null}Start with the cable from the Feather to the light sensor.
			{:else if light == null}Check the BH1750 connection and address.
			{:else}Check the second cable and the BME280 address. Some boards need 0x76 instead of 0x77.{/if}
			If you change an address in setup, download and install the matching file.
		{:else}
			One complete report arrived. The next one confirms the program is repeating.
		{/if}
	</p>
	<Button variant="outline" disabled={engine.serialDisconnecting} onclick={() => engine.disconnectSerial()}>Disconnect and return to setup</Button>
{/if}
