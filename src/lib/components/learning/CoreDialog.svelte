<script lang="ts">
	import { Dialog } from 'bits-ui';
	import Cpu from '@lucide/svelte/icons/cpu';
	import X from '@lucide/svelte/icons/x';
	import { buttonVariants } from '../ui/button';
</script>

<Dialog.Root>
	<Dialog.Trigger class={buttonVariants({ variant: 'outline', size: "lg", class: "max-w-full whitespace-normal h-auto py-2" })}>
		<Cpu class="text-orange-600 dark:text-orange-400" /> Two cores working together
	</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-[70] bg-slate-950/65 backdrop-blur-xs" />
		<Dialog.Content class="fixed top-1/2 left-1/2 z-[71] max-h-[96dvh] w-[min(96vw,54rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-2xl bg-background text-foreground shadow-2xl">
			<header class="flex items-start justify-between gap-2 border-b px-3 py-3 sm:px-6">
				<div>
					<Dialog.Title class="text-xl font-bold tracking-tight">Two cores working together</Dialog.Title>
					<Dialog.Description class="text-sm text-muted-foreground">Each tick is an invented time unit. This model neither measures RP2350 performance nor emulates instructions.</Dialog.Description>
				</div>
				<Dialog.Close class={buttonVariants({ variant: 'ghost', size: 'icon-lg' })} aria-label="Close core lab"><X /></Dialog.Close>
			</header>
			{#await import('./CoreLab.svelte')}
				<p role="status" class="p-4">Loading processor lab…</p>
			{:then { default: CoreLab }}
				<CoreLab />
			{:catch}
				<p role="alert" class="p-4">The processor lab could not load. Check your connection and reload the page.</p>
			{/await}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
