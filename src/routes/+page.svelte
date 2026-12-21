<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import { getContext } from 'svelte';
	import WelcomeScreen from '$lib/components/WelcomeScreen.svelte';

	const onConnect = getContext<(trigger: HTMLElement) => void>('openConnection');
</script>

<PageMeta
	title="Ziggolo — Learn electronics by experimenting"
	description="Build a room monitor with virtual sensors or connect a real board. Learn electronics and MicroZig in your browser."
/>

<WelcomeScreen {onConnect} />
