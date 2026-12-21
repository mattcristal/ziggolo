<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import ReferenceWorkspace from '$lib/components/ReferenceWorkspace.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageMeta
	title="{data.entry?.name ?? 'Electronics reference'} — Ziggolo"
	description={data.entry?.definition ?? 'Look up electronics terms, board features, sensors and connections.'}
/>

<ReferenceWorkspace term={data.route.term} />
