<script lang="ts">
	import { onMount } from 'svelte';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Check from '@lucide/svelte/icons/check';
	import Usb from '@lucide/svelte/icons/usb';
	import { loadProgress } from '$lib/learning/storage';
	import { status } from '$lib/learning/progress';
	import { nextWorkshopStep, stages, streaming, workshopLessons, workshopSteps } from '$lib/learning/workshop';
	import { engine } from '$lib/sim/engine.svelte';
	import { Button } from '../ui/button';
	import KitPreview from '../KitPreview.svelte';
	import WorkshopReadings from './WorkshopReadings.svelte';

	let { live, onConnect }: { live: boolean; onConnect: (trigger: HTMLElement) => void } = $props();
	const progress = loadProgress();
	const complete = workshopLessons.filter(item => status(progress, item) === 'Completed').map(item => item.id);
	let now = $state(Date.now());
	onMount(() => {
		const timer = setInterval(() => now = Date.now(), 1000);
		return () => clearInterval(timer);
	});
	let ready = $derived(engine.serialConnected && !engine.blinkConnected && streaming(engine.history, now));
	let done = $derived(ready ? [...complete, 'live'] : complete);
	let next = $derived(workshopSteps.find(id => !done.includes(id)));
	const title = (id: string) => workshopLessons.find(item => item.id === id)?.title ?? (engine.serialConnected ? 'Check real readings' : 'Real board setup');
</script>

<section class="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
	{#if live}
		<a class="text-sm font-medium underline underline-offset-4" href="#workshop">Workshop plan</a>
		<h1 data-view-heading tabindex="-1" class="mt-4 text-3xl font-bold tracking-tight outline-none sm:text-4xl">Build your room monitor</h1>
		{#if !engine.serialConnected}
			<div class="mt-6 grid items-start gap-8 lg:grid-cols-2">
				<div class="space-y-5 leading-relaxed">
					<p>Match the parts on your desk to the picture. Leave the board unplugged until both sensors are connected.</p>
					<ol class="list-decimal space-y-3 pl-5 marker:font-bold">
						<li>Connect the Feather to the light sensor, then the light sensor to the weather sensor.</li>
						<li>Install the ready-made Zig program on the Feather. This replaces the old program. Your virtual edits stay in the browser.</li>
						<li>Choose the board in your browser. We’ll check for four measurements from the two sensors.</li>
					</ol>
					{#if !engine.serialSupported}
						<p role="status" class="rounded-xl bg-muted p-3 text-sm">To receive data, open this page over HTTPS or localhost in desktop Chrome or Edge. You can still follow the wiring guide here.</p>
					{/if}
					<Button class="ziggolo-primary min-h-11" aria-haspopup="dialog" onclick={event => onConnect(event.currentTarget)}><Usb /> Start guided setup</Button>
				</div>
				<KitPreview />
			</div>
		{:else if engine.blinkConnected}
			<p class="my-4">Blink only sends the red light’s state. Disconnect, unplug the board and follow the setup with both sensors selected.</p>
			<Button onclick={() => engine.disconnectSerial()} disabled={engine.serialDisconnecting}>Disconnect Blink</Button>
		{:else}
			<WorkshopReadings {ready} {now} />
		{/if}
		<div class="mt-8 flex flex-wrap items-center gap-4 border-t pt-5">
			<Button href={'#workshop/' + nextWorkshopStep('live')} variant="outline">Next · Trace a sensor message <ArrowRight /></Button>
			<p class="text-sm text-muted-foreground">The next exercise uses a virtual board. {engine.serialConnected ? 'Your real board can stay connected.' : 'You can come back here with a kit later.'}</p>
		</div>
	{:else}
		<header class="mb-8">
			<p class="font-semibold text-amber-800 dark:text-amber-300">One-day workshop</p>
			<h1 data-view-heading tabindex="-1" class="mt-2 text-3xl font-bold tracking-tight outline-none sm:text-5xl">From a blinking light to live data</h1>
			<p class="mt-3 max-w-2xl leading-relaxed text-muted-foreground">By the end, you’ll be able to cover a sensor, see the light reading fall on your computer and explain how it got there.</p>
		</header>
		<div class="grid items-start gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
			<ol>
				{#each stages as stage, i}
					{@const current = next && stage.ids.includes(next)}
					{@const finished = stage.ids.every(id => done.includes(id))}
					<li class="relative flex gap-4 pb-7 last:pb-0" aria-current={current ? 'step' : undefined}>
						{#if i < stages.length - 1}<span class="absolute top-10 bottom-1 left-4 w-px bg-border"></span>{/if}
						<span class="grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold {finished ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : current ? 'bg-amber-500 text-zinc-950' : 'bg-muted'}">
							{#if finished}<Check class="size-4" /><span class="sr-only">Complete</span>{:else}{i+1}{/if}
						</span>
						<div class="grow">
							<div class="flex flex-wrap items-baseline justify-between gap-x-3">
								<h2 class="text-lg font-semibold tracking-tight">{stage.title}</h2>
								<span class="text-xs text-muted-foreground">{stage.time}</span>
							</div>
							<p class="mt-1 text-sm leading-relaxed text-muted-foreground">{stage.description}</p>
							<div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
								{#each stage.ids as id}
									{#if next === id}
										<Button class="ziggolo-primary min-h-11 h-auto whitespace-normal text-left" href={'#workshop/' + id}>{title(id)} <ArrowRight /></Button>
									{:else}
										<a class="inline-flex min-h-9 items-center gap-1 text-sm font-medium underline decoration-muted-foreground/50 underline-offset-4" href={'#workshop/' + id}>
											{#if done.includes(id)}<Check class="size-4 text-emerald-600" /><span class="sr-only">Complete</span>{/if}{title(id)}
										</a>
									{/if}
								{/each}
							</div>
						</div>
					</li>
				{/each}
			</ol>
			<aside class="space-y-5 text-sm leading-relaxed">
				<KitPreview />
				<div>
					<h2 class="text-lg font-semibold">{next ? 'What to bring' : 'Show your working monitor'}</h2>
					{#if next}
						<p class="mt-2">For the real build, use an Adafruit Feather RP2350 with HSTX, both sensors above, two STEMMA QT cables and a USB-C data cable. Open Ziggolo in desktop Chrome or Edge.</p>
						<p class="mt-2 text-muted-foreground">Start without hardware. The setup includes a ready-made program, so you can leave installing Zig for later.</p>
					{:else}
						<p class="mt-2">Open <a href="#dashboard" class="underline">Sensor Readings</a>. Cover and uncover the light sensor. Ask a partner which number will change and which part of the kit sends it to the computer.</p>
					{/if}
				</div>
				<details class="border-t pt-4">
					<summary class="cursor-pointer font-semibold">More time? Dig deeper</summary>
					<div class="mt-2 grid gap-3 underline underline-offset-4">
						<a href="#learn/instruction">Follow one instruction through the processor</a>
						<a href="#learn/clock">Change how often the board takes a reading</a>
						<a href="#learn/repair">Practice finding a loose cable</a>
						<a href="#learn">Browse all lessons and projects</a>
					</div>
				</details>
			</aside>
		</div>
		<p class="mt-8 border-t pt-4 text-sm text-muted-foreground">Times include practice and discussion. Lessons share your Learn progress. The real board check only passes while both sensors are sending data.</p>
	{/if}
</section>
