<script lang="ts">
	import BoardJourney from './BoardJourney.svelte';
	import { Dialog } from 'bits-ui';
	import { useEngine } from '$lib/sim/context';
	import type { ZiggoloEngine } from '$lib/sim/engine.svelte';
	import type { CycleRecording } from '$lib/sim/virtualBus';
	import type { Topic } from '$lib/learning/howItWorks';
	import { buttonVariants } from './ui/button';
	import Route from '@lucide/svelte/icons/route';
	import X from '@lucide/svelte/icons/x';

	const local = useEngine();
	let { topic = 'light', engine = local, label = 'How it works' }: { label?: string; topic?: Topic; engine?: ZiggoloEngine } = $props();
	let open = $state(false);
	let recording = $state.raw<CycleRecording | null>(null);
	$effect(() => {
		if (!open || engine.serialConnected) recording = null;
		else if (!recording && engine.latestCycle) recording = engine.latestCycle;
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Trigger class={buttonVariants({ variant: 'outline', size: 'lg' })}>
		<Route class="text-orange-600 dark:text-orange-400" /> {label}
	</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-[70] bg-slate-950/65 backdrop-blur-xs" />
		<Dialog.Content class="fixed top-1/2 left-1/2 z-[71] max-h-[96dvh] w-[min(96vw,62rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-2xl bg-background text-foreground shadow-2xl">
			<header class="flex items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
				<div>
					<Dialog.Title class="text-xl font-bold tracking-tight">How it works</Dialog.Title>
					<Dialog.Description class="text-sm text-muted-foreground">Follow one cycle of the virtual board.</Dialog.Description>
				</div>
				<Dialog.Close class={buttonVariants({ variant: 'ghost', size: 'icon-lg' })} aria-label="Close explanation"><X /></Dialog.Close>
			</header>
			<div class="p-4 sm:p-6">
				{#if recording}
					{#await import('./learning/CyclePlayer.svelte')}
						<p role="status" class="p-4">Loading cycle replay…</p>
					{:then { default: CyclePlayer }}
						<CyclePlayer base={recording} initialTopic={topic} />
					{:catch}
						<p role="alert" class="p-4">The cycle replay could not load. Check your connection and reload the page.</p>
					{/await}
				{:else if engine.serialConnected}
					The real board can send sensor readings and LED states over USB. These reports, called telemetry, don’t show the comparisons, memory or messages between chips. Switch to simulation to follow a decision.
				{:else if engine.firmwareStatus !== 'running'}
					The board is {engine.firmwareStatus}. Start the program to record a cycle.
				{:else}
					Waiting for the next measurement…
				{/if}
				<BoardJourney />
				<Dialog.Close class={buttonVariants({ variant: 'outline', class: 'mt-5' })}>Return to the simulator</Dialog.Close>
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
