<script lang="ts">
	import { useEngine } from '../sim/context';
	import { FIRMWARE_EXAMPLES } from '../sim/presets';
	import { templateGuides } from '../learning/editor';
	import GuidedCoding from './learning/GuidedCoding.svelte';
	import { coding } from '../learning/coding.svelte';
	import { Button } from './ui/button';

	const engine = useEngine();
	let navigation = $state<HTMLDivElement>();
	function openTemplate(id: string) {
		engine.drafts.open(id);
		coding.mode = 'full';
		navigation?.querySelector<HTMLButtonElement>('[data-mode="full"]')?.focus();
		navigation?.scrollIntoView({ block: 'start' });
	}

	const modes = [['blink', 'Blink LED'], ['guided', 'Guided coding'], ['full', 'Full editor']] as const;
	let { guided = false }: { guided?: boolean } = $props();
	$effect(() => {
		if (!guided) coding.saveEditor();
	});
</script>

{#if !guided}
	<div bind:this={navigation} class="flex scroll-mt-28 flex-wrap items-center gap-1 border-b p-2">
		{#each modes as [mode, title]}
			<Button data-mode={mode} class="max-sm:px-2 max-sm:text-xs" variant={coding.mode === mode ? 'secondary' : 'ghost'} aria-pressed={coding.mode === mode}
				onclick={() => coding.mode = mode}>
				{title}
			</Button>
		{/each}
		<span class="px-2 text-xs text-muted-foreground">
			{coding.mode === 'full' ? 'Simulation only. Edit the highlighted settings. Zig isn’t compiled here.' : 'Practice on a separate virtual board.'}
		</span>
	</div>
{/if}
{#if !guided && coding.mode === 'blink'}
	{#await import('./editor/BlinkGuide.svelte')}
		<p role="status" class="p-4">Loading Blink LED…</p>
	{:then { default: BlinkGuide }}
		<BlinkGuide />
		<section class="space-y-3 border-t p-4" aria-labelledby="templates-title">
			<h2 id="templates-title" class="font-semibold">Try a sensor template</h2>
			<p class="text-sm text-muted-foreground">Choose a project to open in Full editor. Each template keeps its own edits.</p>
			<div class="grid gap-3 sm:grid-cols-2">
				{#each FIRMWARE_EXAMPLES as example}
					{@const guide = templateGuides[example.mode]}
					<button class="rounded-lg bg-muted/50 p-4 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
						onclick={() => openTemplate(example.id)}>
						<span class="block font-semibold">{guide.title}</span>
						<span class="mt-1 block text-sm leading-relaxed">{guide.intro}</span>
						<span class="mt-2 block text-xs font-medium text-orange-800 dark:text-orange-300">{example.name}</span>
					</button>
				{/each}
			</div>
		</section>
	{:catch}
		<p role="alert" class="p-4">Blink LED could not load. Check your connection and reload the page.</p>
	{/await}
{:else if !guided && coding.mode === 'guided'}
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
