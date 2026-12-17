<script lang="ts">
	import { onDestroy } from 'svelte';
	import Sun from '@lucide/svelte/icons/sun';
	import Cable from '@lucide/svelte/icons/cable';
	import Cpu from '@lucide/svelte/icons/cpu';
	import Braces from '@lucide/svelte/icons/braces';
	import Usb from '@lucide/svelte/icons/usb';
	import Monitor from '@lucide/svelte/icons/monitor';
	import Chart from '@lucide/svelte/icons/chart-line';
	import { engine } from '$lib/sim/engine.svelte';
	import { practiceBoard, changeCable } from '$lib/learning/hardware';
	import { fields, stages, reconnectPracticeUsb } from '$lib/learning/readingJourney';
	import { Button } from '../ui/button';
	import SparklineChart from '../SparklineChart.svelte';

	const icons = [Sun, Cable, Cpu, Braces, Usb, Monitor, Chart];
	const practice = practiceBoard();
	onDestroy(() => practice.destroy());
	let simulate = $state(false);
	let live = $derived(engine.serialConnected && !simulate);
	let board = $derived(live ? engine : practice);
	let usb = $state(true);
	let connected = $derived(live || usb);
	let sample = $derived(connected ? board.latest : null);
	let step = $state(0);
	let selected = $state(0);
	let field = $derived(fields[selected]);
	let series = $derived(board.history.map(item => item[field.key]));

	function setLight(lux: number) {
		practice.env.lux = lux;
		practice.sampleEnvironment();
		selected = 0;
	}
</script>

<div class="space-y-4 p-4 text-sm leading-relaxed sm:p-6">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<strong>{live ? 'Real board · USB' : 'Simulation · Separate practice board'}</strong>
		{#if engine.serialConnected}
			<Button variant="outline" size="sm" onclick={() => simulate = !simulate}>{live ? 'Try the simulation' : 'Show real board'}</Button>
		{/if}
	</div>
	{#if live}
		<p>{engine.blinkConnected ? 'Blink reports the LED state. Use the room monitor program for sensor readings or try the simulation.' : 'Cover the light sensor with your hand. Watch the next message for a lower lux value.'}</p>
	{:else}
		<div class="space-y-3">
			<label class="flex items-center gap-3">Room light
				<input class="min-w-0 flex-1 accent-orange-600" type="range" min="0" max="1200" step="10" value={practice.env.lux} oninput={e => setLight(e.currentTarget.valueAsNumber)} />
				<span class="w-16 text-right tabular-nums">{practice.env.lux} lux</span>
			</label>
			<div class="flex flex-wrap gap-2">
				<Button size="sm" onclick={() => setLight(practice.env.lux < 80 ? 640 : 10)}>{practice.env.lux < 80 ? 'Uncover sensor' : 'Cover sensor'}</Button>
				<Button size="sm" variant="outline" onclick={() => { changeCable(practice, 'second'); selected = 1; }}>{practice.cable2Connected ? 'Unplug weather sensor' : 'Reconnect weather sensor'}</Button>
				<Button size="sm" variant="outline" onclick={() => { usb = !usb; if (usb) reconnectPracticeUsb(practice); }}>{usb ? 'Disconnect USB' : 'Reconnect USB'}</Button>
			</div>
			<p role="status">{#if !usb}
				USB is disconnected. With separate power, the board still measures {practice.latest?.lux} lux. No messages reach the browser.
			{:else if !practice.cable2Connected}
				The weather sensor can’t answer, so its values are null (missing). Light still arrives over USB.
			{:else if practice.env.lux < 80}
				Less light reaches the sensor. Look for the lower lux value in the message below.
			{:else}
				Cover the sensor to see how a change in light travels to the chart.
			{/if}</p>
		</div>
	{/if}

	<section class="rounded-xl bg-[#141c2b] p-3 text-white sm:p-5" aria-label="Message inspector">
		<div class="relative grid grid-cols-7">
			<div class="absolute inset-x-[7%] top-5 h-px bg-slate-600">
				{#if sample}
					<span class="signal pointer-events-none absolute -top-1 z-[1] size-2 rounded-full bg-orange-400"></span>
				{/if}
			</div>
			{#each stages as [name, title], i}
				{@const Icon = icons[i]}
				<button class="relative flex flex-col items-center gap-1 rounded-md text-xs hover:text-orange-300 focus-visible:outline-2" aria-label={name + ' · ' + title} aria-pressed={i === step} onclick={() => step = i}>
					<span class="grid size-10 max-w-full place-items-center rounded-full {step === i ? 'bg-orange-400 text-slate-950' : 'bg-slate-700'}">
						<Icon class="size-5" />
					</span>
					<span class="hidden sm:inline">{name}</span>
					<span class="sm:hidden">{i + 1}</span>
				</button>
			{/each}
		</div>
		{#if live && engine.blinkConnected && sample}
			<p class="mt-4">Latest USB message · Red light {sample.led ? 'on' : 'off'}</p>
			<code class="break-all">{engine.latestBoardMessage}</code>
		{:else if sample}
			<p class="mt-4 text-xs text-slate-300">{live ? 'Decoded sensor values' : 'Simulated message'} · Select a field to chart it</p>
			<div class="my-2 flex flex-wrap items-center font-mono text-xs">
				{'{'}
				{#each fields as { key }, i}
					<button class="rounded px-1 py-2 hover:underline {selected === i ? 'bg-orange-400 text-slate-950' : ''}" aria-pressed={selected === i} onmouseenter={() => selected = i} onclick={() => selected = i}>"{key}":{sample[key] ?? 'null'}</button>{i < fields.length - 1 ? ',' : ''}
				{/each}
				{'}'}
			</div>
			{#if live}
				<details class="mb-3 text-xs text-slate-300">
					<summary class="cursor-pointer">Full message from USB</summary>
					<code class="break-all">{engine.latestBoardMessage}</code>
				</details>
			{/if}
			<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
				{#each fields as { label, key, unit }, i}
					<button class="rounded-lg p-2 text-left tabular-nums {selected === i ? 'bg-white/10 text-orange-300' : 'text-white'}" aria-pressed={selected === i} onclick={() => selected = i}>
						<span class="block text-xs">{label}</span>
						<strong>{sample[key] === null ? 'Missing' : sample[key] + ' ' + unit}</strong>
					</button>
				{/each}
			</div>
			{#if sample[field.key] !== null}
				<div class="mt-3 rounded-lg bg-background p-2 text-foreground">
					<SparklineChart values={series} color="#ea580c" unit={field.unit} height={60} />
				</div>
			{/if}
		{:else}
			<p class="mt-4 text-center">{connected ? 'Waiting for a reading from the board…' : 'USB disconnected · No incoming messages'}</p>
		{/if}
	</section>
	<section class="space-y-2">
		<h3 class="font-semibold">{step + 1} / {stages.length} · {stages[step][0]} · {stages[step][1]}</h3>
		<p>{stages[step][2]}</p>
		{#key step}
			<details>
				<summary class="w-fit cursor-pointer font-medium text-orange-800 dark:text-orange-300">Technical details</summary>
				<p>{stages[step][3]}</p>
			</details>
		{/key}
		<Button variant="outline" onclick={() => step = (step + 1) % stages.length}>{step === stages.length - 1 ? 'Follow another reading' : 'Next · ' + stages[step + 1][0]}</Button>
	</section>
</div>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.signal { animation: travel 3s linear infinite; }
	}
	@keyframes travel {
		from { left: 0; }
		to { left: 100%; }
	}
</style>
