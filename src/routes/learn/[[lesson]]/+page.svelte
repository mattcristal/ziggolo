<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import LearningWorkspace from '$lib/components/LearningWorkspace.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageMeta
	title="{data.lesson?.title ?? 'Learn electronics by doing'} — Ziggolo"
	description={data.lesson?.description ?? 'Explore electronics through hands-on lessons and projects with a virtual board.'}
/>

{#key data.lesson?.id}
	<LearningWorkspace initialLesson={data.lesson?.id} />
{/key}
