<script lang="ts">
	import { goto } from '$app/navigation';
	import { engine } from '$lib/sim/engine.svelte';
	import { playgroundPath } from '$lib/stores/navigation';
	import PlaygroundWorkspace from '$lib/components/PlaygroundWorkspace.svelte';
	import BlinkWorkspace from '$lib/components/BlinkWorkspace.svelte';
	import { playgroundItems } from '$lib/components/SidebarNav.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{engine.blinkConnected ? 'Blink LED' : playgroundItems[data.route.page].label} — Ziggolo Playground</title>
</svelte:head>

{#if engine.blinkConnected}
	<BlinkWorkspace />
{:else}
	<PlaygroundWorkspace route={data.route} navigateTo={(page, tab) => goto(playgroundPath(page, tab), {
		reset: data.route.page !== page
	})} />
{/if}
