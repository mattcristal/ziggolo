<script lang="ts">
	import { untrack } from 'svelte';
	import ZigSyntax from '../learning/ZigSyntax.svelte';
	import { ledParts } from '../../learning/zigSyntax';
	import Play from '@lucide/svelte/icons/play';
	import Pause from '@lucide/svelte/icons/pause';
	import { blinkProgram, type BlinkDelay } from '../../learning/blink';
	import { ZiggoloEngine } from '../../sim/engine.svelte';
	import { provideEngine } from '../../sim/context';
	import { Button } from '../ui/button';
	import CopyButton from '../CopyButton.svelte';
	import BoardGraphic from './BoardGraphic.svelte';
	import SourceEditor from './SourceEditor.svelte';

	const board = new ZiggoloEngine(true);
	provideEngine(board);
	let delay = $state<BlinkDelay>(500);
	let shortcut = $state(false);
	let program = $derived(blinkProgram(delay, shortcut));
	let index = $state(untrack(() => program.loopStart - 1));
	let running = $state(false);
	// Only manual steps should move the code, including after a pause.
	let followOperation = $state(true);
	let step = $derived(program.steps[index]);

	// The shorter loop visits the same lines with alternating LED states.
	let secondPass = $state(false);

	function select(i: number) {
		if (i < 0 || i >= program.steps.length) return;
		running = false;
		followOperation = true;
		index = i;
		if (i <= program.loopStart || i === program.steps.length - 1) secondPass = false;
		board.redLedOn = secondPass ? !step.on : step.on;
	}
	function toggleRun() {
		followOperation = false;
		running = !running;
		if (running) {
			secondPass = false;
			board.redLedOn = true;
			index = program.loopStart + 1;
		}
	}
	$effect(() => {
		if (!running) return;
		const { loopStart } = program;
		const timer = setInterval(() => {
			board.redLedOn = !board.redLedOn;
			secondPass = shortcut && !board.redLedOn;
			index = loopStart + (shortcut || board.redLedOn ? 1 : 3);
		}, delay);
		return () => clearInterval(timer);
	});
</script>

<div class="flex flex-wrap items-center gap-3 border-b px-4 py-3">
	<div class="mr-auto">
		<h2 class="font-semibold">Blink the red LED</h2>
		<p class="text-sm text-muted-foreground">Zig is a language for writing instructions. Run this simulated loop to see how timing makes a light blink.</p>
	</div>
	<CopyButton label="Copy Zig" size="sm" text={() => program.source} />
	<Button class="w-32 bg-orange-400 font-semibold text-slate-950 hover:bg-orange-300" onclick={toggleRun}>
		{#if running}<Pause />Pause{:else}<Play />Run blink{/if}
	</Button>
</div>
<details class="border-b px-4 py-3 text-sm leading-relaxed">
	<summary class="w-fit cursor-pointer font-medium">How does Zig control a light?</summary>
	<div class="mt-3 max-w-prose space-y-3">
		<p>A pin is an electrical connection on the chip. Pin 7 connects to the red light. Telling the chip which signal to send through that pin is an example of low-level programming.</p>
		<code class="block rounded-lg bg-[#101a30] p-3 text-slate-100">pins.led.put(1);</code>
		<ZigSyntax parts={ledParts} />
		<h3 class="font-semibold">What does MicroZig do?</h3>
		<p>You choose pin 7, name it <code>led</code> and decide when to switch it on. MicroZig provides the startup code that gets the chip ready to run your program.</p>
		<p>Its hardware tools translate <code>put(1)</code> into a change to a control setting inside the chip. You can use the pin by name without looking up where that setting lives. These tools form the hardware abstraction layer, or <code>hal</code>.</p>
		<p>On a real board, a tool called a compiler first translates Zig into instructions the chip understands. Here the practice board simulates the example.</p>
	</div>
</details>
<div class="guide">
	<div class="min-w-0 h-[clamp(10rem,28dvh,16rem)] lg:h-[clamp(30rem,60dvh,39rem)]">
		{#key program}
			<SourceEditor value={program.source} operation={step} {followOperation} fontSize={14} label="Blink LED MicroZig source"
				online={line => select(program.steps.findIndex(s => s.line === line))} />
		{/key}
	</div>
	<div class="flex flex-col gap-3 border-t bg-muted/20 p-4 lg:border-t-0 lg:border-l lg:p-5">
		<div class="flex items-center justify-center gap-4 lg:flex-col lg:gap-1">
			<div class="w-32 max-w-[50%] lg:w-64 lg:max-w-full">
				<BoardGraphic color="#202331" />
			</div>
			<div class="flex w-28 items-center gap-2 text-sm font-medium">
				<span class="size-3 rounded-full {board.redLedOn ? 'bg-red-500 shadow-[0_0_10px_#ef4444]' : 'bg-slate-500'}"></span>
				Red LED {board.redLedOn ? 'on' : 'off'}
			</div>
		</div>
		<div class="flex justify-between gap-2">
			<Button variant="outline" disabled={index === 0} onclick={() => select(index - 1)}>Back</Button>
			<Button variant="outline"
				onclick={() => select((index + 1) % program.steps.length)}>
				{index === program.steps.length - 1 ? 'Start over' : index === program.loopStart - 1 && !shortcut ? 'Turn LED on' : 'Next line'}
			</Button>
		</div>
		<div aria-live="polite" class="space-y-1">
			{#if running}
				<h3 class="font-semibold">One blink every {delay * 2} ms</h3>
				<p class="text-sm leading-relaxed">The LED stays on for {delay} milliseconds and off for {delay} milliseconds. {shortcut ? 'Toggle switches the light once per loop.' : 'Watch the highlight move between the two waits.'}</p>
			{:else}
				<p class="text-xs font-medium text-muted-foreground">Line {step.line} · Step {index + 1} of {program.steps.length}</p>
				<h3 class="font-semibold">{step.title}</h3>
				<p class="text-sm leading-relaxed">{step.why}</p>
			{/if}
		</div>
	</div>
</div>
<div class="flex flex-wrap items-center gap-x-6 gap-y-3 border-t px-4 py-3 text-sm">
	<label>Wait after each switch
		<select class="ml-1 rounded-md border bg-background p-1.5" bind:value={delay}
			onchange={() => { if (!running) select(program.loopStart + 1); }}>
			{#each [250, 500, 1000] as ms}<option value={ms}>{ms} ms</option>{/each}
		</select>
	</label>
	<label class="flex items-center gap-2">
		<input type="checkbox" checked={shortcut} onchange={event => {
			shortcut = event.currentTarget.checked;
			select(program.loopStart);
		}} />
		Switch with one instruction (toggle)
	</label>
</div>
<style>
	@media (min-width: 64rem) {
		.guide { display: grid; grid-template-columns: minmax(0, 1fr) minmax(19rem, 36%); }
	}
</style>
