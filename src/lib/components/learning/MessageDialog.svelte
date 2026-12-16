<script lang="ts">
	import { tick } from 'svelte';
	import type { NewI2CTransaction } from '$lib/sim/virtualBus';
	import { Button } from '../ui/button';

	let dialog: HTMLDialogElement;
	let message = $state.raw<NewI2CTransaction>();
	export async function inspect(tx: NewI2CTransaction) {
		message = tx;
		await tick();
		dialog.showModal();
		dialog.scrollTop = 0;
	}
</script>

<dialog bind:this={dialog} aria-label="Inspect I²C message" onclose={() => message = undefined}
	class="fixed m-auto max-h-[94dvh] w-[min(96vw,46rem)] max-w-none overflow-auto overscroll-contain rounded-2xl border bg-background text-foreground shadow-xl backdrop:bg-slate-950/65">
	<header class="sticky top-0 z-10 flex items-center justify-between gap-2 border-b bg-background px-4 py-2">
		<h2 class="font-semibold">Inspect I²C message</h2>
		<Button size="sm" variant="outline" onclick={() => dialog.close()}>Close</Button>
	</header>
	{#if message}
		<div class="p-3 sm:p-5">
			{#await import('./BusMessage.svelte')}
				<p role="status">Loading message…</p>
			{:then { default: BusMessage }}
				<BusMessage tx={message} />
			{:catch}
				<p role="alert">Couldn’t load the diagram. Reload the page to try again.</p>
			{/await}
		</div>
	{/if}
</dialog>
