<script lang="ts">
	import Copy from '@lucide/svelte/icons/copy';
	import Check from '@lucide/svelte/icons/check';
	import { Button } from './ui/button';

	let { label, text, disabled = false, size = 'xs' }: {
		label: string;
		text: () => string;
		disabled?: boolean;
		size?: 'xs' | 'sm';
	} = $props();

	let result = $state<'idle' | 'copied' | 'failed'>('idle');

	async function copy() {
		result = 'idle';
		try {
			await navigator.clipboard.writeText(text());
			result = 'copied';
		} catch {
			result = 'failed';
		}
	}

	$effect(() => {
		if (result !== 'copied') return;
		const timer = setTimeout(() => result = 'idle', 1500);
		return () => clearTimeout(timer);
	});
</script>

<Button variant="outline" {size} {disabled} onclick={copy}>
	{#if result === 'copied'}<Check class="motion-check" aria-hidden="true" />{:else}<Copy aria-hidden="true" />{/if}
	<span aria-live="polite">{result === 'copied' ? 'Copied' : label}</span>
</Button>
{#if result === 'failed'}
	<p role="alert" class="basis-full text-xs text-destructive">Couldn’t copy. Allow clipboard access and try again.</p>
{/if}
