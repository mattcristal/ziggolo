<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head><title>Page unavailable — Ziggolo</title></svelte:head>

<p data-view-heading tabindex="-1" role="alert" class="mx-auto p-6">
	{page.status === 404 ? 'Page not found. Choose another activity from the navigation.' : 'This page could not load. Check your connection and reload the page.'}
</p>
