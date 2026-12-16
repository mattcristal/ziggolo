<script lang="ts">
	import MemoryDialog from './MemoryDialog.svelte';
	import type { ZigPart } from '../../learning/zigSyntax';

	let { parts }: { parts: ZigPart[] } = $props();
	let selected = $state(0);
</script>

<details class="text-sm text-foreground">
	<summary class="w-fit cursor-pointer font-medium">Read this Zig line</summary>
	<p class="mt-2 text-muted-foreground">Select a word or symbol to see what it does.</p>
	<div class="my-2 flex flex-wrap items-center gap-1" role="group" aria-label="Parts of the Zig instruction">
		{#each parts as [code], i}
			<button type="button" aria-pressed={selected === i} aria-label={`Part ${i + 1}, ${code}`}
				class="min-h-9 min-w-8 max-w-full rounded-md bg-muted px-2 font-mono text-xs break-all hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 aria-pressed:bg-orange-400 aria-pressed:text-slate-950"
				onclick={() => selected = i}>{code}</button>
		{/each}
	</div>
	<p class="leading-relaxed" aria-live="polite">{parts[selected][1]}</p>
	{#if [':', 'f32', 'u32', 'u7'].includes(parts[selected][0])}
		<div class="mt-2"><MemoryDialog zig /></div>
	{/if}
</details>
