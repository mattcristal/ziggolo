<script lang="ts">
	import { tick, untrack } from 'svelte';
	import Cpu from '@lucide/svelte/icons/cpu';
	import Restart from '@lucide/svelte/icons/rotate-ccw';
	import { Button } from '../ui/button';
	import GlossaryTerm from '../GlossaryTerm.svelte';
	import VariableLab from './VariableLab.svelte';
	import IntegerLab from './IntegerLab.svelte';
	import SignalScene from './SignalScene.svelte';
	import { rpStats, datasheet } from '$lib/data/hardwareDocs';
	import { ledColor } from '$lib/learning/howItWorks';
	import { advance, byteView, measure, predictions, weights, type Counter } from '$lib/learning/memory';

	const experiments = ['Reading', 'Power cut', 'Bits', 'Zig types', 'Variables'];
	const titles = ['Remember a sensor reading', 'What survives a power cut?', 'Understand bits and bytes', 'Can you store 256 in a u8?', 'How does a number fit in memory?'];
	let { guided = false, zig = false, counter = $bindable({ phase: 'ready', count: null }) }: { guided?: boolean; zig?: boolean; counter?: Counter } = $props();
	let tab = $state(untrack(() => guided ? 1 : zig ? 3 : 0));
	let lux = $state(640);
	let reading = $derived(measure(lux));
	let led = $derived(ledColor(reading.cycle));
	let restartId = $state(0);
	let value = $state(64);
	let byte = $derived(byteView(value));
	let selected = $state<number | null>(null);
	let power = $derived(tab === 1);
	let counting = $derived(power && counter.count !== null);

	$effect(() => {
		if (!counting) return;
		const timer = setInterval(() => counter = advance(counter, 'tick'), 1000);
		return () => clearInterval(timer);
	});

	const choices: HTMLInputElement[] = [];

	async function togglePower() {
		if (counter.phase === 'ready') counter = advance(counter, 'start');
		else if (counter.phase === 'off') counter = advance(counter, 'connect');
		else {
			counter = advance(counter, 'cut');
			await tick();
			choices[0]?.focus();
		}
	}

	function restart() {
		selected = null;
		if (tab === 0) lux = 640;
		if (power) counter = { phase: 'ready', count: null };
		if (tab === 2) value = 64;
		if (tab >= 3) restartId++;
	}

	let cells = $derived(power ? [
		['Start', 'At startup the processor sets count to zero.'],
		['Measure', 'Take a light reading once a second.'],
		['Add 1', 'Read the old count, add one and write the result back.'],
		['Repeat', 'Go back to the measurement step.'],
		['Count', 'The running total lives here while the program runs.'],
		[counter.count === null ? '—' : String(counter.count), 'This is the current number of measurements. A dash means no value is available.']
	] : [
		['Read', 'Ask the light sensor for a new measurement.'],
		['Store', 'Keep the reading under the name brightness.'],
		['Compare', 'Check whether brightness is below 400 lux.'],
		['Light', 'Choose purple below the limit and green otherwise.'],
		['Brightness', 'The program can look up this reading again without asking the sensor.'],
		[String(reading.brightness), 'This is the current reading in lux. The next measurement replaces it.']
	]);
</script>

<div class="space-y-4 p-3 text-sm leading-relaxed sm:p-6">
	<div class="flex flex-wrap items-center justify-between gap-2">
		{#if !guided}
			<div role="group" aria-label="Experiments" class="grid grid-cols-2 rounded-lg bg-muted p-1 sm:flex sm:flex-wrap">
				{#each experiments as name, i}
					<button class="min-h-10 rounded-md px-2 font-medium aria-pressed:bg-background aria-pressed:shadow-sm sm:px-4"
						aria-pressed={tab === i} onclick={() => { tab = i; selected = null; }}>{i+1}. {name}</button>
				{/each}
			</div>
		{/if}
		<Button variant="ghost" size="lg" onclick={restart}><Restart /> Restart experiment</Button>
	</div>
	<h3 class="text-lg font-bold">{titles[tab]}</h3>
	{#if tab === 0}
		<div class="grid items-center gap-3 sm:grid-cols-[15rem_1fr] sm:gap-6">
			<div class="mx-auto w-full max-w-60">
				<SignalScene cycle={reading.cycle} stage={reading.reply} topic="light" playing />
			</div>
			<div>
				<p>Information tells us something about the world. A sensor turns light into a number measured in lux. Move the slider to send a new reading.</p>
				<label class="mt-3 block font-medium">Brightness · {lux} lux
					<input type="range" min="0" max="1000" step="10" bind:value={lux} class="block h-10 w-full accent-orange-600" />
				</label>
				<code class="block rounded-lg bg-muted p-2 font-semibold" aria-live="polite">const brightness = {reading.brightness};</code>
			</div>
		</div>
		<p>A <GlossaryTerm term="variable" label="variable" /> gives a value a name. Each measurement creates a new <code>brightness</code>. The word <code>const</code> keeps that reading fixed for this pass through the program.</p>
	{:else if power}
		<p>Start a program that counts one measurement every second. Let it count a few times, then disconnect its only power source.</p>
		{#if counter.phase === 'off'}
			<fieldset>
				<legend class="mb-2">Power is completely off. The last count was {counter.before}. What will the board remember?</legend>
				<div class="flex flex-wrap gap-2">
					{#each predictions as choice, i}
						<label class="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg bg-muted px-3">
							<input type="radio" name="prediction" class="accent-orange-600" value={choice}
								bind:this={choices[i]} checked={counter.prediction === choice}
								onchange={() => { if (counter.phase === 'off') counter.prediction = choice; }} />
							{choice}
						</label>
					{/each}
				</div>
			</fieldset>
		{/if}
		<div class="flex flex-wrap items-center gap-3">
			<output class="mr-auto text-lg font-semibold tabular-nums" aria-live="off">Measurements · {counter.count ?? '—'}</output>
			<Button class="ziggolo-primary min-h-11" disabled={(counter.phase === 'off' && !counter.prediction) || (guided && counter.count === 0)} onclick={togglePower}>
				{counter.phase === 'ready' ? 'Start program' : counter.phase === 'off' ? 'Reconnect USB power' : 'Disconnect USB power'}
			</Button>
		</div>
		<div role="status">
			{#if counter.phase === 'restarted'}
				<strong>{counter.prediction === predictions[0] ? 'You got it!' : 'Only the program survived.'} The count went from {counter.before} to 0 at startup.</strong>
				Flash traps electrical charge even without power, so the saved program (<GlossaryTerm term="firmware" label="firmware" />) survived.
				SRAM needs power to hold values. The program started again and set its counter to zero. A reset with power still on can leave data in SRAM.
			{:else if counter.phase === 'running'}
				Each measurement adds one to the count in working memory.
			{/if}
		</div>
	{:else if tab === 4}
		{#key restartId}<VariableLab initial={reading.brightness} />{/key}
	{:else if tab === 3}
		{#key restartId}<IntegerLab />{/key}
	{:else}
		<p>A bit is a single 0 or 1. Eight bits make one <GlossaryTerm term="byte" label="byte" />. Switch bits on to add their values. Can you make a sensor reading of 100 lux?</p>
		<div class="rounded-xl bg-[#111c30] p-2 text-white sm:p-5">
			<div class="grid grid-cols-8 gap-0.5 sm:gap-2">
				{#each weights as weight, i}
					<button class="rounded-md bg-white/10 py-3 font-mono hover:bg-white/20 aria-pressed:bg-orange-400 aria-pressed:text-slate-950"
						aria-label="Bit worth {weight}" aria-pressed={!!(value & weight)} onclick={() => value ^= weight}>
						<span class="block text-xs">{weight}</span><strong class="text-xl">{byte.binary[i]}</strong>
					</button>
				{/each}
			</div>
			<p class="mt-4 text-center font-mono">{weights.filter(w => value & w).join(' + ') || '0'} = {value}</p>
		</div>
		<dl class="flex flex-wrap justify-around gap-3 text-center" aria-live="polite">
			{#each [['Binary', byte.binary], ['Decimal', value], ['Hexadecimal', byte.hex]] as [label, result]}
				<div><dt class="text-muted-foreground">{label}</dt><dd class="font-mono text-lg font-bold">{result}</dd></div>
			{/each}
		</dl>
		<p>{value === 100 ? 'Exactly 100 lux! ' : ''}One unsigned byte holds a whole number from 0 to 255. A reading of 640 lux needs more than one byte.</p>
		<div class="flex items-center gap-3 rounded-xl bg-muted p-3">
			<span class="size-10 shrink-0 rounded-full border" style:background-color={'rgb(' + value + ', 0, 0)'}></span>
			<p>The same bits can set the red part of an LED color. Red is {value} out of 255. Green and blue are off.</p>
		</div>
		<details>
			<summary class="cursor-pointer py-2 font-semibold">Optional · How to read hexadecimal</summary>
			Hexadecimal uses 16 digits. After 0–9, A–F stand for 10–15. Each group of four bits makes one digit.
			Here {byte.binary.slice(0,4)} gives {byte.hex[2]} and {byte.binary.slice(4)} gives {byte.hex[3]}.
			The prefix 0x marks the number as hexadecimal. In a web color, pairs of digits set red, green and blue, giving <code>#{byte.hex.slice(2)}0000</code>.
		</details>
	{/if}

	{#if tab < 2}
		<figure>
			<div class="grid items-center gap-3 rounded-xl bg-[#111c30] p-3 text-center text-white sm:grid-cols-3 sm:p-5">
				{#each ['External flash', 'Internal SRAM'] as name, i}
					{#if i}
						<div class="flex items-center justify-center gap-2 text-orange-300 sm:flex-col">
							<Cpu class="size-6 shrink-0" />
							<div><strong>Processor</strong>
								<p class="text-sm text-white">{power ? counting ? 'Reads count → adds 1 → stores count' : counter.phase === 'off' ? 'Power off' : 'Ready' : reading.brightness + ' < ' + reading.limit + '? ' + (reading.brightness < reading.limit ? 'Yes' : 'No')}</p>
								{#if !power}<span class="inline-block size-3 rounded-full" style:background-color={led.hex}></span> {led.name} LED{/if}
							</div>
						</div>
					{/if}
					<div>
						<strong>{name} · {i ? rpStats.sram.value : rpStats.flash.value}</strong>
						<p class="mb-2 text-xs text-slate-300">{i ? 'RP2350 working memory' : 'Feather program storage'}</p>
						<div class="grid grid-cols-2 gap-1">
							{#each (i ? [4,5] : [0,1,2,3]) as n}
								<button class="min-h-10 rounded-md bg-white/10 text-xs font-semibold hover:bg-white/20 aria-pressed:bg-orange-400 aria-pressed:text-slate-950 sm:text-sm"
									class:col-span-2={i === 1}
									aria-pressed={selected === n} onclick={() => selected = n}>{cells[n][0]}</button>
							{/each}
						</div>
					</div>
				{/each}
			</div>
			<figcaption class="mt-2 text-xs text-muted-foreground">Tiny sample of memory. These cells illustrate ideas. They don’t show actual addresses, compiler placement or processor registers.</figcaption>
		</figure>
		<p aria-live="polite" class="border-l-2 border-orange-500 pl-3">{selected === null ? 'Select a cell to explore an instruction or a working value.' : cells[selected][1]}</p>
		{#if !power}
			<p>The processor follows instructions from <GlossaryTerm term="flash" label="flash memory" />. It keeps the reading in working memory, called <GlossaryTerm term="ram" />. The RP2350 uses a type called SRAM. The processor reads the value back to choose the LED color. Try crossing {reading.limit} lux.</p>
		{/if}
		<details>
			<summary class="cursor-pointer py-2 font-semibold">What do RAM and SRAM mean?</summary>
			<GlossaryTerm term="ram" /> means random access memory. The processor can go straight to any working value.
			The RP2350 uses static RAM (<GlossaryTerm term="sram" />). Static means each bit holds its state without needing regular refreshes while powered.
			SRAM can hold instructions too. Here the processor reads instructions directly from external flash.
		</details>
	{/if}
	<a class="inline-block text-xs text-muted-foreground underline underline-offset-4" href="{datasheet}#page=312" target="_blank" rel="noreferrer">RP2350 datasheet · §1.1 and Chapter 4</a>
</div>
