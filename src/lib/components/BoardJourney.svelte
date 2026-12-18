<script lang="ts">
	import { Dialog } from 'bits-ui';
	import Route from '@lucide/svelte/icons/route';
	import X from '@lucide/svelte/icons/x';
	import { buttonVariants } from './ui/button';
</script>

<Dialog.Root>
	<Dialog.Trigger class={buttonVariants({ variant: 'outline', size: 'sm' })}>
		<Route class="text-orange-600 dark:text-orange-400" /> From board to browser
	</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-[90] bg-slate-950/65 backdrop-blur-xs" />
		<Dialog.Content class="fixed top-1/2 left-1/2 z-[91] max-h-[94dvh] w-[min(95vw,48rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-2xl bg-background text-foreground shadow-xl">
			<header class="sticky top-0 z-10 flex items-start justify-between gap-2 border-b bg-background p-4 sm:px-6">
				<div>
					<Dialog.Title class="text-xl font-bold tracking-tight">From board to browser</Dialog.Title>
					<Dialog.Description class="text-sm text-muted-foreground">How does light in a room become a number on a website?</Dialog.Description>
				</div>
				<Dialog.Close aria-label="Close board lesson" class={buttonVariants({ variant: 'ghost', size: 'icon' })}><X /></Dialog.Close>
			</header>
			{#await import('./learning/ReadingJourney.svelte')}
				<p role="status" class="p-6">Loading lesson…</p>
			{:then { default: ReadingJourney }}
				<ReadingJourney />
			{:catch}
				<p role="alert" class="p-6">The lesson could not load. Check your connection and reload the page.</p>
			{/await}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
