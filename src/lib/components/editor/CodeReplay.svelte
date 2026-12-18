<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { Button } from '../ui/button';
	import ChipMap from '../guides/ChipMap.svelte';
	import ValueBytes from '../learning/ValueBytes.svelte';
	import MessageDialog from '../learning/MessageDialog.svelte';
	import NextPass from './NextPass.svelte';
	import SourceEditor from './SourceEditor.svelte';
	import { parts } from '../../data/rp2350';
	import type { Walkthrough } from '../../learning/followCode';

	let { recording: original, fontSize, exit }: { recording: Walkthrough; fontSize: number; exit: () => void } = $props();
	let recording = $state.raw(untrack(() => original));
	let previous = $state.raw<Walkthrough>();
	let editing = $state(false);
	let viewer: MessageDialog;
	let index = $state(0);
	let playing = $state(false);
	let pane = $state('Code');
	let step = $derived(recording.steps[index]);
	let end = $derived(index === recording.steps.length - 1);
	let controls = $state<HTMLDivElement>();
	let inspector = $state<HTMLDivElement>();
	let explanation = $state<HTMLDivElement>();
	let previousValues = $derived(previous?.steps.at(-1)?.values);
	let focused = $derived([...step.values].sort((a,b) => Number(step.focus.includes(b.name)) - Number(step.focus.includes(a.name))));
	onMount(() => controls?.querySelector<HTMLButtonElement>('[aria-label="Next operation"]')?.focus());
	async function showPass(next?: Walkthrough) {
		editing = false;
		if (next) {
			previous = next === original ? undefined : recording;
			recording = next;
			seek(previous ? next.loopStart : 0);
		}
		await tick();
		controls?.querySelector<HTMLButtonElement>('[aria-label="Next operation"]')?.focus();
	}
	function seek(n: number) {
		playing = false;
		index = n;
	}
	$effect(() => {
		if (!playing) return;
		if (index === recording.steps.length - 1) {
			playing = false;
			return;
		}
		const timer = setTimeout(() => index++, 5500);
		return () => clearTimeout(timer);
	});
	$effect(() => {
		if (step) {
			if (inspector) inspector.scrollTop = 0;
			if (explanation) explanation.scrollTop = 0;
		}
	});
</script>

<div class="flex h-[min(92dvh,52rem)] flex-col text-sm">
	<header class="flex items-center justify-between gap-2 border-b px-3 py-2">
		<div>
			<h2 class="font-semibold">Follow your code</h2>
			<p class="text-xs text-muted-foreground">{previous ? 'Practice pass' : 'Flashed'} · {recording.program} · One simulated cycle<span class="lg:hidden"> · Zig isn’t compiled</span></p>
		</div>
		<Button size="sm" variant="ghost" onclick={exit}>Exit</Button>
	</header>
	<MessageDialog bind:this={viewer} />
	{#if editing}
		<NextPass current={recording} apply={showPass} cancel={() => showPass()} />
	{:else}
		<div bind:this={explanation} class="max-h-[32dvh] overflow-auto bg-orange-400/10 px-4 py-3" aria-live="polite" aria-atomic="true">
			<p class="text-xs font-medium text-orange-800 dark:text-orange-300">Operation {index + 1} of {recording.steps.length} · Line {step.range.line} · {parts[step.part].label}</p>
			<h3 class="my-1 text-lg font-semibold">{step.title}</h3>
			<p>{step.explanation}</p>
			{#if step.messages}
				<div class="mt-2 flex flex-wrap gap-1">
					{#each step.messages as tx}
						<Button size="sm" variant="outline" aria-haspopup="dialog" onclick={() => { playing = false; viewer.inspect(tx); }}>
							Inspect I²C · 0x{tx.address.toString(16).toUpperCase()}
						</Button>
					{/each}
				</div>
			{/if}
		</div>
		<div class="flex flex-wrap items-center gap-1 border-y p-2" bind:this={controls}>
			<Button size="sm" variant="ghost" onclick={() => seek(0)}>Restart</Button>
			<Button size="sm" variant="outline" disabled={!index} aria-label="Previous operation" onclick={() => seek(index - 1)}>Previous</Button>
			<Button size="sm" class="bg-orange-400 text-slate-950 hover:bg-orange-300" disabled={end} aria-label="Next operation" onclick={() => seek(index + 1)}>Next</Button>
			<Button size="sm" variant="ghost" disabled={end} onclick={() => playing = !playing}>{playing ? 'Pause' : 'Continue'}</Button>
			<Button size="sm" variant="outline" onclick={() => { playing = false; editing = true; }}>Try another pass</Button>
			{#if previous}<Button size="sm" variant="ghost" onclick={() => showPass(original)}>Original</Button>{/if}
			<span class="ml-auto hidden text-xs text-muted-foreground lg:block">The chip map illustrates the example. Zig isn’t compiled.</span>
		</div>
		<div class="flex gap-1 border-b p-1 lg:hidden" role="group" aria-label="Replay views">
			{#each ['Code', 'Hardware', 'Memory'] as name}
				<Button size="sm" class="flex-1" variant={pane === name ? 'secondary' : 'ghost'} aria-pressed={pane === name} onclick={() => pane = name}>{name}</Button>
			{/each}
		</div>
		<div class="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:grid-rows-[47%_53%]">
			<div class="min-h-0 min-w-0 lg:row-span-2 lg:border-r" class:max-lg:hidden={pane !== 'Code'}>
				<SourceEditor value={recording.source} operation={step.range} {fontSize} />
			</div>
			<div class="min-h-0 overflow-hidden bg-[#0a1629]" class:max-lg:hidden={pane !== 'Hardware'}>
				<div inert aria-hidden="true" class="chip h-full w-full">
					<ChipMap detailed={false} selected={step.part} replay={{ led: step.led, reply: step.reply }} />
				</div>
			</div>
			<div bind:this={inspector} class="min-h-0 overflow-auto p-3" class:max-lg:hidden={pane !== 'Memory'}>
				<h3 class="mb-1 font-semibold">Memory and values</h3>
				{#if step.focus.includes('Heat check') || step.focus.includes('Dark check')}
					{@const heat = step.focus.includes('Heat check')}
					{@const input = heat ? recording.cycle.result.sample?.temp_c : recording.cycle.result.sample?.lux}
					{@const limit = heat ? recording.cycle.config.tempWarnC : recording.cycle.config.luxDarkThreshold}
					{@const yes = recording.cycle.result.decision.rule === (heat ? 'heat' : 'dark')}
					<div class="my-2 rounded-xl bg-[#111c30] p-3 text-center text-xs text-white">
						<p class="font-semibold">{input == null ? 'No reading to compare' : input + (heat ? ' ≥ ' : ' < ') + limit + (heat ? ' °C?' : ' lux?')}</p>
						<div class="mt-2 grid grid-cols-2 gap-2">
							{#each [true,false] as branch}
								<div class="rounded-md p-2 {yes === branch ? 'bg-orange-400 font-semibold text-slate-950' : 'bg-white/10'}">
									{#if yes === branch}<span class="sr-only">Chosen · </span>{/if}
									{branch ? heat ? 'Yes · Red' : 'Yes · Purple' : heat ? 'No · Check light' : 'No · Green'}
								</div>
							{/each}
						</div>
					</div>
				{/if}
				{#key step}
					{#each focused as item}
						{@const prior = previousValues?.find(v => v.name === item.name)}
						<div class={["rounded-md px-2 py-1.5", step.focus.includes(item.name) && "bg-orange-400/15"]}>
							<div class="flex flex-wrap justify-between gap-x-2 font-mono text-xs font-semibold">
								<span>{item.name}</span><span>{item.value}</span>
							</div>
							<p class="text-xs text-muted-foreground">{item.kind} · {item.description}
								{#if item.changed}<strong class="text-orange-800 dark:text-orange-300"> · New this step</strong>{/if}</p>
							{#if prior && prior.value !== item.value}
								<p class="text-xs font-medium">Previous pass · {prior.value}</p>
							{/if}
							{#if item.number}
								{@const number = item.number}
								<details class="text-xs" ontoggle={event => { if (event.currentTarget.open) playing = false; }}>
									<summary class="w-fit cursor-pointer py-2 font-semibold">Inspect {number.type} bytes</summary>
									<ValueBytes {...number} />
									<p class="mt-1">Example storage for this number. Compiler placement and optional values can use a different layout.</p>
								</details>
							{/if}
						</div>
					{/each}
				{/key}
			</div>
		</div>
	{/if}
</div>

<style>
	.chip :global(svg) { height: 100%; }
</style>
