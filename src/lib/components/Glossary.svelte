<script lang="ts">
	import { tick, untrack } from 'svelte';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import { categories, glossary, searchTerms, termIds, type Category, type TermId } from '$lib/data/glossary';
	import { HARDWARE_DOC_TOPICS } from '$lib/data/hardwareDocs';
	import { docsDialog } from '$lib/stores/docsDialog.svelte';
	import { lessons } from '$lib/learning/lessons';

	let { term }: { term?: TermId } = $props();
	let query = $state('');
	let category = $state<Category>();
	let letter = $state('');
	let expanded = $state(untrack(() => term));
	let results = $derived(searchTerms(query, category, letter));
	const letters = [...new Set(termIds.map(id => glossary[id].name[0]))];

	let search: HTMLInputElement;

	export function focusSearch() {
		search.focus({ preventScroll: true });
		search.scrollIntoView({ block: 'center' });
	}

	function reset() {
		query = '';
		category = undefined;
		letter = '';
		expanded = undefined;
	}

	async function reveal(id: TermId) {
		reset();
		expanded = id;
		await tick();
		const target = document.getElementById('term-' + id);
		target?.focus({ preventScroll: true });
		target?.scrollIntoView({ block: 'center' });
	}

	$effect(() => {
		if (term) void reveal(term);
		else reset();
	});
</script>

<section aria-labelledby="glossary-title" class="mt-10">
	<h2 id="glossary-title" class="text-3xl font-bold tracking-tight">Glossary</h2>
	<div class="mt-5 flex flex-wrap gap-3">
		<input bind:this={search} type="search" aria-label="Search glossary" placeholder="Search terms or abbreviations" bind:value={query}
			class="min-h-11 w-full min-w-0 flex-1 basis-64 rounded-lg border bg-background px-3 focus-visible:outline-ring" />
		<select aria-label="Glossary category" bind:value={category} class="min-h-11 rounded-lg border bg-background px-3">
			<option value={undefined}>All categories</option>
			{#each categories as item}<option value={item}>{item}</option>{/each}
		</select>
	</div>
	<div role="group" aria-label="First letter" class="my-3 flex flex-wrap gap-1">
		{#each ['', ...letters] as initial}
			<button class="min-h-9 min-w-9 rounded-md px-2 text-sm font-medium hover:bg-muted aria-pressed:bg-amber-500 aria-pressed:text-zinc-950"
				aria-pressed={letter === initial} onclick={() => letter = initial}>{initial || 'All'}</button>
		{/each}
	</div>
	<div class="flex min-h-11 items-center justify-between text-sm">
		<p role="status" class="text-muted-foreground">{results.length === 0 ? 'No matching terms' : results.length === 1 ? '1 term' : results.length + ' terms'}</p>
		{#if query || category || letter}<button class="py-2 underline" onclick={reset}>Clear filters</button>{/if}
	</div>
	<ul class="divide-y border-y">
		{#each results as id (id)}
			{@const entry = glossary[id]}
			<li>
				<h3>
					<button id="term-{id}" class="flex w-full items-center gap-3 rounded-md py-4 text-left font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
						aria-expanded={expanded === id} aria-controls="meaning-{id}" onclick={() => expanded = expanded === id ? undefined : id}>
						{entry.name}
						<span class="ml-auto text-xs font-normal text-muted-foreground">{entry.category}</span>
						<ChevronDownIcon class="size-4 shrink-0 transition-transform {expanded === id ? 'rotate-180' : ''}" aria-hidden="true" />
					</button>
				</h3>
				<div id="meaning-{id}" hidden={expanded !== id} class="motion-enter max-w-prose space-y-3 pb-6 leading-relaxed">
					{#if expanded === id}
						{#if entry.aliases.length}<p class="text-sm text-muted-foreground">{entry.aliases.join(' · ')}</p>{/if}
						<p class="motion-focus rounded-md">{entry.definition}</p>
						<p class="border-l-2 border-amber-500 pl-3"><strong>Example</strong> {entry.example}</p>
						{#if entry.detail}<p>{entry.detail}</p>{/if}
						<div class="flex flex-wrap items-center gap-x-4 text-sm">
							<span class="text-muted-foreground">Related terms</span>
							{#each entry.related as other}
								<a class="py-2 underline underline-offset-4" href="/reference/{other}">{glossary[other].name}</a>
							{/each}
						</div>
						<div class="flex flex-wrap gap-x-5 text-sm font-medium text-amber-800 dark:text-amber-300">
							{#if entry.lesson}
								<a class="py-2 hover:underline" href="/learn/{entry.lesson}">Lesson · {lessons.find(item => item.id === entry.lesson)?.title}</a>
							{/if}
							{#if entry.guide}
								{@const guide = entry.guide}
								<button class="py-2 hover:underline" aria-haspopup="dialog" onclick={event => docsDialog.open(guide, 'overview', event.currentTarget)}>Guide · {HARDWARE_DOC_TOPICS.find(item => item.id === guide)?.shortLabel}</button>
							{/if}
						</div>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
</section>
