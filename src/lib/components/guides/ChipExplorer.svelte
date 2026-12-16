<script lang="ts">
	import CoreDialog from "../learning/CoreDialog.svelte";
	import MemoryDialog from '../learning/MemoryDialog.svelte';
	import HowItWorks from '../HowItWorks.svelte';
	import type { ZiggoloEngine } from '$lib/sim/engine.svelte';
	import { tick } from 'svelte';
	import { Dialog } from 'bits-ui';
	import Cpu from '@lucide/svelte/icons/cpu';
	import X from '@lucide/svelte/icons/x';
	import { Button } from '$lib/components/ui/button';
	import { datasheet } from '$lib/data/hardwareDocs';
	import { parts, tour, type PartId } from '$lib/data/rp2350';
	import GlossaryTerm from '../GlossaryTerm.svelte';
	import PartExperiment from './PartExperiment.svelte';
	import ChipMap from './ChipMap.svelte';

	let { engine }: { engine?: ZiggoloEngine } = $props();
	let experiment = $state(false);
	let detailed = $state(false);
	let selected = $state<PartId>('core0');
	let touring = $state(false);
	let part = $derived(parts[selected]);
	let index = $derived(tour.indexOf(selected));
	let controls: HTMLDivElement;
	let explanation: HTMLDivElement;
	let tourButton = $state<HTMLButtonElement | null>(null);
	let nextButton = $state<HTMLButtonElement | null>(null);

	async function select(id: PartId, pointer = false) {
		selected = id;
		if (pointer) {
			await tick();
			explanation.scrollIntoView({ block: 'nearest' });
		}
	}

	async function start() {
		detailed = false;
		experiment = false;
		touring = true;
		select(tour[0]);
		await tick();
		nextButton?.focus({ preventScroll: true });
		explanation.scrollIntoView({ block: 'nearest' });
	}

	async function end() {
		touring = false;
		await tick();
		tourButton?.focus();
		controls.scrollIntoView({ block: 'nearest' });
	}
</script>

<Dialog.Root onOpenChange={(open) => {
	if (open) {
		experiment = detailed = touring = false;
		selected = 'core0';
	}
}}>
	<Dialog.Trigger class="ziggolo-primary inline-flex min-h-11 w-fit items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring">
		<Cpu class="size-4" /> Explore inside the chip
	</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs" />
		<Dialog.Content class="fixed top-1/2 left-1/2 z-[61] flex max-h-[96dvh] w-[min(96vw,920px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border bg-background text-foreground shadow-xl">
			<header class="flex items-center justify-between px-3 py-2 sm:px-6 sm:pt-4">
				<Dialog.Title class="text-xl font-bold tracking-tight sm:text-2xl">Inside the RP2350</Dialog.Title>
				<Dialog.Close aria-label="Close chip explorer" class="grid size-10 place-items-center rounded-lg hover:bg-muted"><X class="size-5" /></Dialog.Close>
			</header>
			<div class="overflow-y-auto px-3 pb-5 sm:px-6">
				<Dialog.Description class="max-w-[79ch] text-sm leading-relaxed">
					The Feather is the whole board. The RP2350 is a chip on it called a microcontroller.
					Inside, two processors called cores can follow your program’s instructions.
				</Dialog.Description>
				<div bind:this={controls} class="my-3 flex flex-wrap items-center justify-between gap-2">
					<div class="flex rounded-lg bg-muted p-1" role="group" aria-label="Diagram view">
						{#each ['Essential', 'Detailed'] as name, i}
							<Button size="sm" variant={detailed === Boolean(i) ? 'outline' : 'ghost'}
								aria-pressed={detailed === Boolean(i)}
								onclick={() => {
									detailed = Boolean(i);
									if (detailed) touring = false;
									else if (index < 0) select('core0');
								}}>{name}</Button>
						{/each}
					</div>
					{#if touring}
						<Button variant="ghost" onclick={end}>Exit tour</Button>
					{:else}
						<CoreDialog />
						<MemoryDialog />
						<HowItWorks {engine} topic="processor" label="Follow a decision" />
						<Button bind:ref={tourButton} class="ziggolo-primary" onclick={start}>Start tour</Button>
					{/if}
				</div>
				<div class="grid items-start gap-4 md:grid-cols-[1.12fr_1fr] md:gap-6">
					<figure>
						<ChipMap {selected} {select} {detailed} />
						<figcaption class="mt-2 text-center text-xs text-muted-foreground">
							Orange highlights the selected part and its connections. Experiments use simplified models.
						</figcaption>
					</figure>
					<section class="min-w-0 text-sm leading-relaxed md:pt-2">
						{#if touring}
							<div class="mb-3 flex items-center justify-between">
								<span class="font-medium" aria-live="polite">Step {index+1} of {tour.length}</span>
								<Button variant="ghost" onclick={start}>Restart</Button>
							</div>
							<div class="mb-4 flex gap-2">
								<Button variant="outline" disabled={index === 0} onclick={() => select(tour[index-1])}>Previous</Button>
								<Button bind:ref={nextButton} class="ziggolo-primary flex-1" onclick={() => {
									if (index === tour.length-1) end();
									else select(tour[index+1]);
								}}>{index === tour.length-1 ? 'Finish tour' : 'Next'}</Button>
							</div>
						{:else}
							<p class="mb-2 text-muted-foreground">Select a part to see what it does.</p>
						{/if}
						<div aria-live="polite" aria-atomic="true">
							<div bind:this={explanation}>
								<h3 class="text-lg font-bold leading-tight"><span class="text-orange-800 dark:text-orange-300">{part.label}</span> · {part.job}</h3>
								<p class="mt-2">{part.why}</p>
							</div>
							<div class="my-4 border-l-2 border-orange-500 pl-3">
								<h4 class="font-semibold">On your Feather</h4>
								<p>{part.example}</p>
							</div>
						</div>
						{#key selected}
							<details class="mb-3 rounded-xl bg-muted/50 px-3 py-2" bind:open={experiment}>
								<summary class="cursor-pointer py-1 font-semibold text-amber-800 dark:text-amber-300">Try {part.label}</summary>
								{#if experiment}<PartExperiment id={selected} />{/if}
							</details>
							<details open={detailed} class="border-t py-2">
								<summary class="cursor-pointer py-1 font-medium">Technical details</summary>
								<p class="text-muted-foreground">{part.detail}</p>
							</details>
							<div class="flex flex-wrap gap-x-3 gap-y-1">
								<span class="text-muted-foreground">Glossary</span>
								{#each part.terms as term}<GlossaryTerm {term} />{/each}
							</div>
						{/key}
						<a class="mt-5 inline-block text-xs text-muted-foreground underline underline-offset-4" href="{datasheet}#page=15" target="_blank" rel="noreferrer">RP2350 datasheet · Figure 1, p. 14</a>
					</section>
				</div>
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
