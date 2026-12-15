<script lang="ts">
	import GuidedCoding from './learning/GuidedCoding.svelte';
	import { coding } from '../learning/coding.svelte';
	import { Button } from './ui/button';

	let { guided = false }: { guided?: boolean } = $props();
	$effect(() => {
		if (!guided) coding.saveEditor();
	});
</script>

{#if !guided}
	<div class="flex flex-wrap items-center gap-1 border-b p-2">
		{#each ['guided', 'full'] as mode}
			<Button variant={coding.mode === mode ? 'secondary' : 'ghost'} aria-pressed={coding.mode === mode}
				onclick={() => coding.mode = mode === 'full' ? 'full' : 'guided'}>
				{mode === 'guided' ? 'Guided coding' : 'Full editor'}
			</Button>
		{/each}
		<span class="px-2 text-xs text-muted-foreground">
			{coding.mode === 'full' ? 'Simulation only. Edit the highlighted settings. Zig isn’t compiled here.' : 'Practice on a separate virtual board.'}
		</span>
	</div>
{/if}
{#if !guided && coding.mode === 'guided'}
	<GuidedCoding />
{:else}
	{#await import('./editor/FullEditor.svelte')}
		<p role="status" class="p-4">Loading code tools…</p>
	{:then { default: FullEditor }}
		<FullEditor lesson={guided} />
	{:catch}
		<p role="alert" class="p-4">The editor could not load. Check your connection and reload the page.</p>
	{/await}
{/if}
