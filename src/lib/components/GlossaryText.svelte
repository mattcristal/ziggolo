<script lang="ts">
	import { termParts, type TermId } from '$lib/data/glossary';
	import GlossaryTerm from './GlossaryTerm.svelte';

	let { text, terms }: { text: string; terms: Partial<Record<TermId, string>> } = $props();
</script>

{#each termParts(text, terms) as part}{#if part.id}<GlossaryTerm term={part.id} label={part.text} />{:else}{part.text}{/if}{/each}
