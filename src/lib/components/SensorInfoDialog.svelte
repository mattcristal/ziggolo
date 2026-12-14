<script lang="ts">
	import GlossaryText from '$lib/components/GlossaryText.svelte';
	import type { Snippet } from 'svelte';
	import { Dialog } from 'bits-ui';
	import { Button } from '$lib/components/ui/button/index.js';
	import type { HardwareIconComponent } from '$lib/data/hardwareIcons';
	import type { SensorLessonSection } from '$lib/data/sensorLessons';

	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import XIcon from '@lucide/svelte/icons/x';

	interface Props {
		open: boolean;
		title: string;
		description: string;
		action: string;
		icon: HardwareIconComponent;
		accent: string;
		sections: SensorLessonSection[];
		readings: Snippet;
		technicalDetails: Snippet;
		onDismiss: () => void;
		onCloseAutoFocus: (event: Event) => void;
	}

	let {
		open, title, description, action, icon: SensorIcon, accent, sections,
		readings, technicalDetails, onDismiss, onCloseAutoFocus,
	}: Props = $props();
	let continueButton = $state<HTMLButtonElement | null>(null);
</script>

<Dialog.Root {open} onOpenChange={(next) => { if (!next) onDismiss(); }}>
	<Dialog.Portal>
		<Dialog.Overlay
			class="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs motion-safe:data-[state=open]:animate-in motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:fade-out-0 motion-safe:data-[state=open]:fade-in-0"
		/>
		<Dialog.Content
			class="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-border bg-background text-foreground shadow-2xl motion-safe:data-[state=open]:animate-in motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:fade-out-0 motion-safe:data-[state=open]:fade-in-0"
			onOpenAutoFocus={(event) => {
				if (continueButton) {
					event.preventDefault();
					continueButton.focus({ preventScroll: true });
				}
			}}
			{onCloseAutoFocus}
		>
			<div class="flex shrink-0 items-start gap-3 border-b border-border p-4 sm:gap-4 sm:px-6 sm:py-5">
				<span class="flex size-10 shrink-0 items-center justify-center rounded-xl border sm:size-12 {accent}">
					<SensorIcon class="size-5 sm:size-6" />
				</span>
				<div class="min-w-0 flex-1">
					<Dialog.Title class="text-xl leading-tight font-bold tracking-tight sm:text-2xl">
						{title}
					</Dialog.Title>
					<Dialog.Description class="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
						<GlossaryText text={description} terms={{ sensor: 'sensor' }} />
					</Dialog.Description>
				</div>
				<Dialog.Close
					class="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
					aria-label="Close sensor information"
				>
					<XIcon class="size-5" />
				</Dialog.Close>
			</div>

			<div class="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:px-6 sm:py-5">
				{@render readings()}
				{#key sections}
					<div class="divide-y divide-border border-y border-border">
						{#each sections as section (section.title)}
							{@render disclosure(section.title, sectionContent)}
							{#snippet sectionContent()}
								{#if section.body}<p><GlossaryText text={section.body} terms={{ lux: 'lux', current: 'current' }} /></p>{/if}
								{#if section.examples}
									<dl class="space-y-2 {section.body ? 'mt-3' : ''}">
										{#each section.examples as example (example.label)}
											<div>
												<dt class="font-semibold text-foreground">{example.label}</dt>
												<dd>{example.description}</dd>
											</div>
										{/each}
									</dl>
								{/if}
							{/snippet}
						{/each}
						{@render disclosure('Technical details', technicalDetails)}
					</div>
				{/key}
			</div>

			<div class="shrink-0 border-t border-border bg-card px-4 py-3 sm:flex sm:justify-end sm:px-6">
				<Button
					bind:ref={continueButton}
					class="min-h-11 w-full whitespace-normal bg-amber-500 px-4 font-semibold text-zinc-950 hover:bg-amber-400 sm:w-auto"
					onclick={onDismiss}
				>
					{action}
					<ArrowRightIcon />
				</Button>
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>

{#snippet disclosure(label: string, content: Snippet)}
	<details class="group">
		<summary class="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-sm px-1 text-sm font-semibold hover:text-muted-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
			{label}
			<ChevronDownIcon class="size-4 shrink-0 text-muted-foreground group-open:rotate-180" />
		</summary>
		<div class="max-w-[65ch] px-1 pb-4 text-sm leading-relaxed text-muted-foreground">
			{@render content()}
		</div>
	</details>
{/snippet}
