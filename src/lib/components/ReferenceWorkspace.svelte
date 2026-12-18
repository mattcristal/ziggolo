<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import { HARDWARE_DOC_TOPICS } from '$lib/data/hardwareDocs';
	import { HARDWARE_TOPIC_ICONS } from '$lib/data/hardwareIcons';
	import { docsDialog } from '$lib/stores/docsDialog.svelte';
	import Glossary from './Glossary.svelte';
	import type { TermId } from '$lib/data/glossary';

	let { term }: { term?: TermId } = $props();
	let glossary: Glossary;
</script>

<section class="mx-auto w-full max-w-[1040px] px-5 pt-9 pb-14 sm:px-8 sm:pt-14" aria-labelledby="reference-title">
	<h1 id="reference-title" data-view-heading tabindex="-1" class="text-4xl font-bold tracking-[-0.045em] outline-none sm:text-5xl">Reference</h1>
	<p class="mt-3 max-w-[55ch] leading-relaxed text-muted-foreground">Look up the board, sensors and connections you use in Ziggolo.
		<button class="font-medium text-amber-800 underline underline-offset-4 dark:text-amber-300" onclick={() => glossary.focusSearch()}>Search the glossary</button>
	</p>
	<ul class="mt-8 grid gap-x-8 divide-y divide-border border-y border-border sm:grid-cols-2 sm:divide-y-0" role="list">
		{#each HARDWARE_DOC_TOPICS as topic (topic.id)}
			{@const icon = HARDWARE_TOPIC_ICONS[topic.id]}
			<li class="sm:border-b sm:[&:nth-last-child(-n+2)]:border-b-0">
				<button type="button" class="group flex min-h-22 w-full items-center gap-3 rounded-lg px-2.5 py-3 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring sm:px-3" aria-haspopup="dialog" onclick={(event) => docsDialog.open(topic.id, 'overview', event.currentTarget)}>
					<span aria-hidden="true"><icon.icon class="size-5 {icon.colorClass}" /></span>
					<span class="min-w-0 flex-1">
						<span class="block font-semibold">{topic.shortLabel}</span>
						<span class="mt-0.5 block text-sm text-muted-foreground">{topic.subtitle}</span>
					</span>
					<ArrowRightIcon class="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
				</button>
			</li>
		{/each}
	</ul>
	<section class="mt-10 max-w-prose" aria-labelledby="uf2-title">
		<h2 id="uf2-title" class="text-2xl font-bold tracking-tight">UF2</h2>
		<p class="mt-2 leading-relaxed text-muted-foreground">
			A <code>.uf2</code> file contains a program ready to install on a microcontroller.
			UF2 stands for USB Flashing Format. Copying a UF2 file to the board in bootloader mode
			writes the program to its built-in storage. This is called flashing.
		</p>
		<h3 class="mt-5 font-semibold">Install a UF2 on the Feather RP2350</h3>
		<ol class="mt-2 list-decimal space-y-2 pl-5 text-muted-foreground">
			<li>Connect the Feather to your computer with a USB data cable.</li>
			<li>Hold <strong>BOOTSEL</strong>, tap <strong>RESET</strong>, then release <strong>BOOTSEL</strong>. A drive named <strong>RP2350</strong> appears.</li>
			<li>Copy a <code>.uf2</code> file built for the Feather RP2350 to that drive. The board replaces its current program, restarts and runs the new one. The drive disappears when the board restarts.</li>
		</ol>
		<p class="mt-4 text-sm">
			<a href="https://learn.adafruit.com/adafruit-feather-rp2350/overview" class="font-medium text-amber-800 underline underline-offset-4 dark:text-amber-300">Adafruit Feather RP2350 documentation</a>
		</p>
	</section>
	<Glossary bind:this={glossary} {term} />
</section>
