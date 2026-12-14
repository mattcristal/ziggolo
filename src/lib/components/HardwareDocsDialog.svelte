<script lang="ts">
	import type { Component } from 'svelte';
	import { Dialog } from 'bits-ui';
	import { docsDialog } from '$lib/stores/docsDialog.svelte';
	import { HARDWARE_DOC_MAP, type HardwareDocTopicId } from '$lib/data/hardwareDocs';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import * as Table from '$lib/components/ui/table/index.js';

	import XIcon from '@lucide/svelte/icons/x';
	import CpuIcon from '@lucide/svelte/icons/cpu';
	import SunIcon from '@lucide/svelte/icons/sun';
	import ThermometerIcon from '@lucide/svelte/icons/thermometer';
	import CableIcon from '@lucide/svelte/icons/cable';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';
	import UsbIcon from '@lucide/svelte/icons/usb';
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import LayersIcon from '@lucide/svelte/icons/layers';
	import CodeIcon from '@lucide/svelte/icons/code-xml';
	import LightbulbIcon from '@lucide/svelte/icons/lightbulb';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import CheckIcon from '@lucide/svelte/icons/check';

	const GUIDE_LOADERS: Record<HardwareDocTopicId, () => Promise<{ default: Component }>> = {
		rp2350: () => import('$lib/components/guides/RP2350Guide.svelte'),
		bh1750: () => import('$lib/components/guides/BH1750Guide.svelte'),
		bme280: () => import('$lib/components/guides/BME280Guide.svelte'),
		i2c: () => import('$lib/components/guides/I2CGuide.svelte'),
		gpio: () => import('$lib/components/guides/GpioLedGuide.svelte'),
		usb_hstx: () => import('$lib/components/guides/UsbHstxGuide.svelte')
	};

	let copiedCode = $state(false);
	let doc = $derived(HARDWARE_DOC_MAP[docsDialog.activeTopic]);
	let guidePromise = $derived(GUIDE_LOADERS[docsDialog.activeTopic]());

	$effect(() => {
		const _topic = docsDialog.activeTopic;
		copiedCode = false;
	});

	async function copyCode() {
		try {
			await navigator.clipboard.writeText(doc.codeSnippet);
			copiedCode = true;
			setTimeout(() => (copiedCode = false), 1500);
		} catch {
			// ignore
		}
	}
</script>

<Dialog.Root bind:open={docsDialog.isOpen}>
	<Dialog.Portal>
		<Dialog.Overlay
			class="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
		/>
		<Dialog.Content
			class="fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[calc(100%-1.5rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-border bg-background text-foreground shadow-2xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
		>
			<!-- Header -->
			<div class="flex items-start justify-between gap-3 border-b border-border bg-muted/25 px-5 py-4">
				<div class="flex items-start gap-3">
					<span
						class="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border {doc.accentClass}"
					>
						{#if doc.id === 'rp2350'}
							<CpuIcon class="size-4.5" />
						{:else if doc.id === 'bh1750'}
							<SunIcon class="size-4.5" />
						{:else if doc.id === 'bme280'}
							<ThermometerIcon class="size-4.5" />
						{:else if doc.id === 'i2c'}
							<CableIcon class="size-4.5" />
						{:else if doc.id === 'gpio'}
							<SparklesIcon class="size-4.5" />
						{:else}
							<UsbIcon class="size-4.5" />
						{/if}
					</span>
					<div>
						<div class="flex flex-wrap items-center gap-2">
							<Dialog.Title class="text-lg font-bold tracking-tight">
								{doc.title}
							</Dialog.Title>
							<Badge variant="outline" class="font-mono text-[11px] font-semibold {doc.accentClass}">
								{doc.badge}
							</Badge>
						</div>
						<Dialog.Description class="mt-1 text-xs text-muted-foreground">
							{doc.subtitle}
						</Dialog.Description>
					</div>
				</div>

				<Dialog.Close
					class="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
					aria-label="Close documentation dialog"
				>
					<XIcon class="size-4" />
				</Dialog.Close>
			</div>

			<!-- Scrollable Body with Inner Tabs -->
			<div class="flex-1 overflow-y-auto px-5 py-4">
				<Tabs.Root
					value={docsDialog.activeTab}
					onValueChange={(v) => (docsDialog.activeTab = v as 'overview' | 'specs' | 'wiring')}
					class="flex flex-col gap-4"
				>
					<Tabs.List class="h-9 w-fit bg-muted/70 p-1">
						<Tabs.Trigger value="overview" class="gap-1.5 px-3 text-xs font-semibold">
							<BookOpenIcon class="size-3.5" />
							<span>Overview</span>
						</Tabs.Trigger>
						<Tabs.Trigger value="specs" class="gap-1.5 px-3 text-xs font-semibold">
							<LayersIcon class="size-3.5" />
							<span>Specs &amp; Registers</span>
						</Tabs.Trigger>
						<Tabs.Trigger value="wiring" class="gap-1.5 px-3 text-xs font-semibold">
							<CodeIcon class="size-3.5" />
							<span>Wiring &amp; Code</span>
						</Tabs.Trigger>
					</Tabs.List>

					<!-- TAB 1: OVERVIEW (Lazy-loaded interactive guide) -->
					<Tabs.Content value="overview" class="mt-0 flex flex-col gap-4">
						{#await guidePromise}
							<div class="flex min-h-[200px] items-center justify-center text-xs text-muted-foreground">
								Loading hardware guide...
							</div>
						{:then { default: GuideComponent }}
							<GuideComponent />
						{/await}
					</Tabs.Content>

					<!-- TAB 2: SPECS & REGISTERS -->
					<Tabs.Content value="specs" class="mt-0 flex flex-col gap-3">
						<h4 class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
							{doc.specsTitle}
						</h4>
						<div class="overflow-x-auto rounded-lg border border-border">
							<Table.Root class="text-xs">
								<Table.Header class="bg-muted/50">
									<Table.Row>
										<Table.Head class="text-[11px] uppercase tracking-wider">Item / Reg</Table.Head>
										<Table.Head class="text-[11px] uppercase tracking-wider">Value</Table.Head>
										<Table.Head class="text-[11px] uppercase tracking-wider">Notes</Table.Head>
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{#each doc.specs as row}
										<Table.Row>
											<Table.Cell class="whitespace-nowrap font-mono font-semibold text-foreground">
												{row.key}
											</Table.Cell>
											<Table.Cell class="whitespace-nowrap font-mono text-amber-700 dark:text-amber-300">
												{row.value}
											</Table.Cell>
											<Table.Cell class="whitespace-normal text-muted-foreground">
												{row.note ?? '—'}
											</Table.Cell>
										</Table.Row>
									{/each}
								</Table.Body>
							</Table.Root>
						</div>
					</Tabs.Content>

					<!-- TAB 3: WIRING & CODE -->
					<Tabs.Content value="wiring" class="mt-0 flex flex-col gap-4">
						<div class="rounded-lg border border-border bg-muted/30 p-3.5">
							<h4 class="text-xs font-semibold text-foreground">{doc.wiringTitle}</h4>
							<ul class="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
								{#each doc.wiringNotes as note}
									<li>{note}</li>
								{/each}
							</ul>
						</div>

						<div class="flex flex-col gap-2">
							<div class="flex items-center justify-between gap-2">
								<h4 class="text-xs font-semibold text-foreground">{doc.codeTitle}</h4>
								<Button variant="outline" size="xs" onclick={copyCode}>
									{#if copiedCode}
										<CheckIcon class="size-3 text-emerald-600 dark:text-emerald-400" />
										<span>Copied</span>
									{:else}
										<CopyIcon class="size-3" />
										<span>Copy snippet</span>
									{/if}
								</Button>
							</div>
							<pre
								class="overflow-x-auto rounded-lg border border-border bg-muted/45 p-3 font-mono text-[11px] leading-relaxed text-foreground dark:bg-zinc-950/90"
							><code>{doc.codeSnippet}</code></pre>
						</div>
					</Tabs.Content>
				</Tabs.Root>

				<!-- Interactive Tip Banner -->
				{#if doc.tip}
					<div
						class="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
					>
						<LightbulbIcon class="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
						<span>{doc.tip}</span>
					</div>
				{/if}
			</div>

			<!-- Footer -->
			<div class="flex items-center justify-between border-t border-border bg-muted/30 px-5 py-2.5">
				<span class="text-[11px] text-muted-foreground">
					Tip: Click any chip or port on the Virtual Hardware Bench to inspect its docs.
				</span>
				<Button variant="outline" size="sm" onclick={() => docsDialog.close()}>
					Close
				</Button>
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
