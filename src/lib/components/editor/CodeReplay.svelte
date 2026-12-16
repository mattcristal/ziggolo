<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '../ui/button';
	import ChipMap from '../guides/ChipMap.svelte';
	import SourceEditor from './SourceEditor.svelte';
	import { parts } from '../../data/rp2350';
	import type { Walkthrough } from '../../learning/followCode';

	let { recording, fontSize, exit }: { recording: Walkthrough; fontSize: number; exit: () => void } = $props();
	let index = $state(0);
	let playing = $state(false);
	let pane = $state('Code');
	let step = $derived(recording.steps[index]);
	let end = $derived(index === recording.steps.length - 1);
	let controls: HTMLDivElement;
	let inspector: HTMLDivElement;
	onMount(() => controls.querySelector<HTMLButtonElement>('[aria-label="Next operation"]')?.focus());
	function seek(n: number) {
		playing = false;
		index = n;
	}
	$effect(() => {
		if (!playing) return;
		if (end) {
			playing = false;
			return;
		}
		const timer = setTimeout(() => index++, 5500);
		return () => clearTimeout(timer);
	});
	$effect(() => {
		if (inspector && step) inspector.scrollTop = 0;
	});
</script>

<div class="flex h-[min(92dvh,52rem)] flex-col text-sm">
	<header class="flex items-center justify-between gap-2 border-b px-3 py-2">
		<div>
			<h2 class="font-semibold">Follow your code</h2>
			<p class="text-xs text-muted-foreground">Flashed · {recording.program} · One simulated cycle<span class="lg:hidden"> · Zig isn’t compiled</span></p>
		</div>
		<Button size="sm" variant="ghost" onclick={exit}>Exit</Button>
	</header>
	<div class="max-h-[32dvh] overflow-auto bg-orange-400/10 px-4 py-3" aria-live="polite" aria-atomic="true">
		<p class="text-xs font-medium text-orange-800 dark:text-orange-300">Operation {index + 1} of {recording.steps.length} · Line {step.range.line} · {parts[step.part].label}</p>
		<h3 class="my-1 text-lg font-semibold">{step.title}</h3>
		<p>{step.explanation}</p>
	</div>
	<div class="flex flex-wrap items-center gap-1 border-y p-2" bind:this={controls}>
		<Button size="sm" variant="ghost" onclick={() => seek(0)}>Restart</Button>
		<Button size="sm" variant="outline" disabled={!index} aria-label="Previous operation" onclick={() => seek(index - 1)}>Previous</Button>
		<Button size="sm" class="bg-orange-400 text-slate-950 hover:bg-orange-300" disabled={end} aria-label="Next operation" onclick={() => seek(index + 1)}>Next</Button>
		<Button size="sm" variant="ghost" disabled={end} onclick={() => playing = !playing}>{playing ? 'Pause' : 'Continue'}</Button>
		<span class="ml-auto hidden text-xs text-muted-foreground lg:block">The chip map illustrates the example. Zig isn’t compiled.</span>
	</div>
	<div class="flex gap-1 border-b p-1 lg:hidden" role="group" aria-label="Replay views">
		{#each ['Code', 'Hardware', 'Values'] as name}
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
		<div bind:this={inspector} class="min-h-0 overflow-auto p-3" class:max-lg:hidden={pane !== 'Values'}>
			<h3 class="mb-1 font-semibold">Values</h3>
			{#each [...step.values].sort((a,b) => Number(step.focus.includes(b.name)) - Number(step.focus.includes(a.name))) as item}
				<div class={["rounded-md px-2 py-1.5", step.focus.includes(item.name) && "bg-orange-400/15"]}>
					<div class="flex flex-wrap justify-between gap-x-2 font-mono text-xs font-semibold">
						<span>{item.name}</span><span>{item.value}</span>
					</div>
					<p class="text-xs text-muted-foreground">{item.kind} · {item.description}
						{#if item.changed}<strong class="text-orange-800 dark:text-orange-300"> · New this step</strong>{/if}</p>
				</div>
			{/each}
		</div>
	</div>
</div>

<style>
	.chip :global(svg) { height: 100%; }
</style>
