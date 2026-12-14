<script lang="ts">
	import { untrack } from 'svelte';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import Previous from '@lucide/svelte/icons/chevron-left';
	import Next from '@lucide/svelte/icons/chevron-right';
	import Restart from '@lucide/svelte/icons/rotate-ccw';
	import { Button } from '../ui/button';
	import { address, explain, ledColor, roomValue, trySettings, type Topic } from '$lib/learning/howItWorks';
	import type { CycleRecording } from '$lib/sim/virtualBus';
	import { formatHexBytes } from '$lib/sim/metrics';
	import { GUIDED_LIGHT_PRESETS, LIGHT_SLIDER_MAX, luxToSlider, sliderToLux } from '$lib/data/lightEnvironment';
	import SignalScene from './SignalScene.svelte';

	let { base, initialTopic }: { base: CycleRecording; initialTopic: Topic } = $props();
	let topic = $state(untrack(() => initialTopic));
	let cycle = $state.raw(untrack(() => base));
	let steps = $derived(explain(cycle, topic, base.result.sampled.lux));
	let index = $state(0);
	let scene: HTMLDivElement;
	let playing = $state(false);
	let delay = $state(4500);
	let end = $derived(index === steps.length - 1);
	let scan = $derived(cycle.result.decision.rule === 'scan');
	let room = $derived(cycle.result.sampled.lux);
	let threshold = $derived(cycle.config.luxDarkThreshold);
	let led = $derived(ledColor(cycle));
	const topics = [['light', 'Light'], ['weather', 'Weather'], ['bus', 'Shared wires']] as const;

	function seek(i: number) {
		playing = false;
		index = i;
	}

	function change(lux: number, limit: number) {
		if (!Number.isFinite(limit) || limit < 0 || limit > 65535) return;
		seek(0);
		cycle = trySettings(base, lux, limit);
	}

	$effect(() => {
		if (!playing) return;
		if (index === steps.length - 1) {
			playing = false;
			return;
		}
		const timer = setTimeout(() => index++, delay);
		return () => clearTimeout(timer);
	});
</script>

<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
	{#if !scan}
		<div class="flex rounded-xl bg-muted p-1">
			{#each topics as [key, name]}
				<button class="min-h-9 rounded-lg px-2 text-sm font-medium aria-pressed:bg-background aria-pressed:shadow-sm sm:px-4"
					aria-pressed={topic === key} onclick={() => { seek(0); topic = key; }}>{name}</button>
			{/each}
		</div>
	{/if}
	<p class="text-sm font-medium text-muted-foreground">
		{cycle === base ? 'Recorded replay' : 'Trial replay'} · {cycle.lightOnly ? 'Light experiment' : cycle.config.mode}
	</p>
</div>

<div class="grid items-start gap-5 md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
	<div class="min-w-0 scroll-mt-4" bind:this={scene}>
		{#key cycle}
			<SignalScene {topic} {cycle} stage={steps[index]} {playing} />
		{/key}
		<div class="mt-4 flex flex-wrap items-center gap-1.5">
			<Button variant="outline" size="icon-lg" aria-label="Restart explanation" title="Restart explanation" onclick={() => seek(0)}><Restart /></Button>
			<Button variant="outline" size="icon-lg" aria-label="Previous step" title="Previous step" disabled={!index} onclick={() => seek(index - 1)}><Previous /></Button>
			<Button class="ziggolo-primary h-9 grow" aria-label={playing ? 'Pause' : 'Play explanation'} onclick={() => { if (end) index = 0; playing = !playing; }}>
				{#if playing}<Pause /> Pause{:else}<Play /> Play<span class="hidden lg:inline">explanation</span>{/if}
			</Button>
			<Button variant="outline" size="icon-lg" aria-label="Next step" title="Next step" disabled={end} onclick={() => seek(index + 1)}><Next /></Button>
			<select class="h-9 rounded-lg border bg-background px-1 text-sm" aria-label="Playback speed" bind:value={delay}>
				<option value={4500}>1×</option><option value={9000}>0.5×</option><option value={13500}>⅓×</option>
			</select>
		</div>
		<div class="mt-4 min-h-32" aria-live="polite" aria-atomic="true">
			<p class="text-sm font-semibold text-orange-800 dark:text-orange-300">Step {index+1} of {steps.length}</p>
			<h3 class="mt-1 text-xl font-bold tracking-tight">{steps[index].title}</h3>
			<p class="mt-1 text-sm leading-relaxed text-muted-foreground">{steps[index].caption}</p>
		</div>
	</div>
	<div class="min-w-0">
		<h3 class="mb-2 font-semibold">Follow the signal</h3>
		<ol class="relative space-y-0.5 before:absolute before:inset-y-5 before:left-5 before:border-l">
			{#each steps as step, i}
				<li>
					<button class="relative flex min-h-10 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted aria-current:bg-orange-500/10 aria-current:font-semibold"
						aria-current={index === i ? 'step' : undefined} onclick={() => { seek(i); scene.scrollIntoView({ block: 'nearest' }); }}>
						<span class="grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold {index === i ? 'bg-orange-400 text-slate-950' : 'bg-muted text-muted-foreground'}">{i+1}</span>
						{step.title}
						{#if step.focus === 'led'}<span class="size-3 rounded-full" style:background={led.hex}></span>{/if}
					</button>
				</li>
			{/each}
		</ol>
	</div>
</div>

{#if !scan}
	<section class="mt-4 rounded-xl bg-muted/60 p-4 text-sm">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h3 class="font-semibold">Try a change</h3>
			{#if cycle !== base}
				<button class="underline underline-offset-4" onclick={() => { seek(0); cycle = base; }}>Restore recording</button>
			{/if}
		</div>
		<p class="mt-1 text-muted-foreground">Change the replay without changing your simulator or code.</p>
		<div class="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
			<label class="grow font-medium">Change brightness · {roomValue(room)} lux
				<input class="block h-8 w-full accent-orange-600" type="range" min="0" max={LIGHT_SLIDER_MAX}
					aria-valuetext={roomValue(room) + ' lux'} value={luxToSlider(room)} oninput={e => change(sliderToLux(e.currentTarget.valueAsNumber), threshold)} />
			</label>
			<div class="flex flex-wrap gap-1">
				{#each GUIDED_LIGHT_PRESETS as preset}
					<Button variant="outline" size="sm" onclick={() => change(preset.lux, threshold)}>{preset.label}</Button>
				{/each}
			</div>
			{#if cycle.lightOnly || cycle.config.mode !== 'comfort'}
				<label class="flex items-center gap-2 font-medium">Threshold (lux)
					<input type="number" min="0" max="65535" step="any" class="h-9 w-24 rounded-md border bg-background px-2"
						value={threshold} oninput={e => change(room, e.currentTarget.valueAsNumber)}
						onchange={e => e.currentTarget.value = String(threshold)} />
				</label>
			{/if}
		</div>
		{#if cycle !== base}
			<p class="mt-2 font-semibold" aria-live="polite">Recorded LED · {ledColor(base).name} → Trial LED · {led.name}</p>
			<p class="mt-1">
				{#if ['dark', 'default'].includes(cycle.result.decision.rule) && cycle.result.sample?.lux != null}
					{steps.at(-3)?.title}
				{/if}
				{steps.at(-2)?.title}. {steps.at(-2)?.caption}
			</p>
		{/if}
	</section>
{/if}
<details class="mt-4 text-sm" ontoggle={e => { if (e.currentTarget.open) playing = false; }}>
	<summary class="cursor-pointer py-2 font-medium">Read all steps</summary>
	<ol class="list-decimal space-y-3 pl-5">
		{#each steps as step}
			<li><strong>{step.title}</strong><p class="text-muted-foreground">{step.caption}</p></li>
		{/each}
	</ol>
</details>
<details class="text-sm" ontoggle={e => { if (e.currentTarget.open) playing = false; }}>
	<summary class="cursor-pointer py-2 font-medium">Advanced · I2C messages</summary>
	<p>The diagram slows down one cycle and groups events by idea. Both sensors can measure continuously. The board requests their latest values. On the shared wires, the board sets the timing on SCL and selects an address. SDA carries requests and replies. Here are the simulated messages in order. ACK means an answer, NACK means no acknowledgement.</p>
	<ol class="mt-3 divide-y">
		{#each cycle.result.transactions as tx}
			<li class="py-2">
				<strong>{address(tx.address)} · {tx.note} · {tx.ack ? 'ACK' : 'NACK'}</strong>
				{#if tx.txBytes.length}<p>Board sent <code>{formatHexBytes(tx.txBytes)}</code></p>{/if}
				{#if tx.rxBytes.length}<p>Board received <code>{formatHexBytes(tx.rxBytes)}</code></p>{/if}
			</li>
		{/each}
	</ol>
</details>
