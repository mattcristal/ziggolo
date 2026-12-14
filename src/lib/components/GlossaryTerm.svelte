<script lang="ts">
	import { docsDialog } from '$lib/stores/docsDialog.svelte';
	import { Popover } from 'bits-ui';
	import XIcon from '@lucide/svelte/icons/x';
	import { glossary, type TermId } from '$lib/data/glossary';

	let { term, label }: { term: TermId; label?: string } = $props();
	const uid = $props.id();
	let entry = $derived(glossary[term]);
</script>

<Popover.Root>
	<Popover.Trigger
		type="button"
		class="cursor-help rounded-xs text-inherit underline decoration-dotted decoration-1 underline-offset-4 hover:decoration-amber-500 focus-visible:outline-2 focus-visible:outline-ring"
		aria-describedby="{uid}-hint"
	>{label ?? entry.name}</Popover.Trigger><span hidden id="{uid}-hint">Show definition</span>
	<Popover.Portal>
		<Popover.Content
			aria-labelledby="{uid}-title"
			aria-describedby="{uid}-meaning {uid}-example"
			sideOffset={8} collisionPadding={12}
			class="z-[80] max-h-[var(--bits-popover-content-available-height)] w-[min(21rem,calc(100vw-1.5rem))] overflow-auto rounded-xl border bg-popover p-4 text-sm leading-relaxed text-popover-foreground shadow-lg"
		>
			<div class="flex items-center justify-between gap-2">
				<strong id="{uid}-title" class="text-base">{entry.name}</strong>
				<Popover.Close aria-label="Close definition" class="-my-1 -mr-1 grid size-9 place-items-center rounded-lg hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
					<XIcon class="size-4" aria-hidden="true" />
				</Popover.Close>
			</div>
			<p id="{uid}-meaning" class="mt-1">{entry.definition}</p>
			<p id="{uid}-example" class="my-3 border-l-2 border-amber-500 pl-3 text-muted-foreground"><span class="sr-only">Example. </span>{entry.example}</p>
			{#if !docsDialog.isOpen}
				<a href="#reference/{term}" class="inline-block py-1 font-medium text-amber-800 underline underline-offset-4 dark:text-amber-300">View in glossary</a>
			{/if}
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>
