<script lang="ts">
	import { provideEngine } from '$lib/sim/context';
	import { ZiggoloEngine } from '$lib/sim/engine.svelte';
	import HowItWorks from '$lib/components/HowItWorks.svelte';
	import type { Component } from 'svelte';
	import { Dialog } from 'bits-ui';
	import { discoveries } from '$lib/learning/hardware';
	import HardwareExperiment from './guides/HardwareExperiment.svelte';
	import Flask from '@lucide/svelte/icons/flask-conical';
	import { docsDialog, type HardwareTab } from '$lib/stores/docsDialog.svelte';
	import { HARDWARE_DOC_MAP, type HardwareDocTopicId } from '$lib/data/hardwareDocs';
	import { HARDWARE_TOPIC_ICONS } from '$lib/data/hardwareIcons';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import * as Table from '$lib/components/ui/table/index.js';

	import XIcon from '@lucide/svelte/icons/x';
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import LayersIcon from '@lucide/svelte/icons/layers';
	import CodeIcon from '@lucide/svelte/icons/code-xml';
	import LightbulbIcon from '@lucide/svelte/icons/lightbulb';
	import CopyButton from './CopyButton.svelte';

	const GUIDE_LOADERS: Record<HardwareDocTopicId, () => Promise<{ default: Component }>> = {
		rp2350: () => import('$lib/components/guides/RP2350Guide.svelte'),
		bh1750: () => import('$lib/components/guides/BH1750Guide.svelte'),
		bme280: () => import('$lib/components/guides/BME280Guide.svelte'),
		i2c: () => import('$lib/components/guides/I2CGuide.svelte'),
		gpio: () => import('$lib/components/guides/GpioLedGuide.svelte'),
		usb_hstx: () => import('$lib/components/guides/UsbHstxGuide.svelte')
	};

	// Reference links have no live board. Give their replays one deterministic
	// recording without starting a polling loop or changing Playground history.
	const reference = provideEngine(new ZiggoloEngine(true));
	reference.env.noiseEnabled = false;
	reference.sampleEnvironment();

	let body: HTMLDivElement;
	let discovery = $derived(discoveries[docsDialog.activeTopic]);
	let doc = $derived(HARDWARE_DOC_MAP[docsDialog.activeTopic]);
	let DocIcon = $derived(HARDWARE_TOPIC_ICONS[docsDialog.activeTopic].icon);
	let guidePromise = $derived(GUIDE_LOADERS[docsDialog.activeTopic]());
</script>

<Dialog.Root bind:open={docsDialog.isOpen}>
	<Dialog.Portal>
		<Dialog.Overlay
			class="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
		/>
		<Dialog.Content
			onCloseAutoFocus={(event) => {
				const target = docsDialog.returnFocus;
				docsDialog.returnFocus = null;
				docsDialog.engine = undefined;
				if (target?.isConnected) {
					event.preventDefault();
					target.focus();
				}
			}}
			class="fixed top-1/2 left-1/2 z-50 flex max-h-[94dvh] w-[calc(100%-1.5rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-border bg-background text-foreground shadow-2xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
		>
			<!-- Header -->
			<div class="flex items-start justify-between gap-3 border-b border-border bg-muted/25 px-3 py-3 sm:px-5 sm:py-4">
				<div class="flex items-start gap-3">
					<span
						class="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border {doc.accentClass}"
					>
						<DocIcon class="size-4.5" />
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
					class="inline-flex size-10 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
					aria-label="Close documentation dialog"
				>
					<XIcon class="size-4" />
				</Dialog.Close>
			</div>

			<!-- Scrollable Body with Inner Tabs -->
			<div bind:this={body} class="flex-1 overflow-y-auto px-3 py-4 sm:px-5">
				<Tabs.Root
					value={docsDialog.activeTab}
					onValueChange={(v) => (docsDialog.activeTab = v as HardwareTab)}
					class="flex flex-col gap-4"
				>
					<Tabs.List class="h-9 w-fit bg-muted/70 p-1 max-sm:grid max-sm:grid-cols-2 max-sm:w-full max-sm:h-auto! max-sm:[&>button]:min-h-10 max-sm:[&>button]:whitespace-normal max-sm:[&>button]:px-1 max-sm:[&_svg]:hidden">
						<Tabs.Trigger value="overview" class="gap-1.5 px-3 text-xs font-semibold">
							<BookOpenIcon class="size-3.5" />
							<span>Discover</span>
						</Tabs.Trigger>
						<Tabs.Trigger value="explore" data-value="explore" class="gap-1.5 px-3 text-xs font-semibold">
							<Flask class="size-3.5" />
							<span>Explore</span>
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
						{#if docsDialog.pin}
							<div class="rounded-xl bg-muted/60 p-4 text-sm">
								<h3 class="font-semibold">{docsDialog.pin.title}</h3>
								<p class="mt-1">{docsDialog.pin.summary}</p>
								<p class="mt-2 text-xs text-muted-foreground">{docsDialog.pin.stats.map(s => s.label + ' · ' + s.value).join(' / ')}</p>
							</div>
						{/if}
						<section class="max-w-prose space-y-3 text-sm leading-relaxed">
							<h3 class="text-xl font-semibold">{discovery.name}</h3>
							<p>{discovery.purpose}</p>
							<p><strong>What can go wrong?</strong> {discovery.failure}</p>
							<p>{discovery.task}</p>
							<Button class="ziggolo-primary min-h-11" onclick={() => {
								docsDialog.activeTab = 'explore';
								body.querySelector<HTMLElement>('[role=tab][data-value=explore]')?.focus();
							}}>Try the experiment</Button>
						</section>
						{#await guidePromise}
							<div class="flex min-h-[200px] items-center justify-center text-xs text-muted-foreground">
								Loading hardware guide...
							</div>
						{:then { default: GuideComponent }}
							<GuideComponent />
						{:catch}
							<p role="alert">The hardware guide could not load. Check your connection and reload the page.</p>
						{/await}
					</Tabs.Content>

					<Tabs.Content value="explore" class="mt-0">
						{#key docsDialog.activeTopic}<HardwareExperiment topic={docsDialog.activeTopic} />{/key}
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
								{#key doc}<CopyButton label="Copy snippet" text={() => doc.codeSnippet} />{/key}
							</div>
							<pre
								class="overflow-x-auto rounded-lg border border-border bg-muted/45 p-3 font-mono text-[11px] leading-relaxed text-foreground dark:bg-zinc-950/90"
							><code>{doc.codeSnippet}</code></pre>
						</div>
					</Tabs.Content>
				</Tabs.Root>

				<!-- Interactive Tip Banner -->
				{#if doc.tip && docsDialog.activeTab !== 'explore'}
					<div
						class="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
					>
						<LightbulbIcon class="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
						<span>{doc.tip}</span>
					</div>
				{/if}
			</div>

			<!-- Footer -->
			<div class="flex items-center justify-between border-t border-border bg-muted/30 px-5 py-2.5 {docsDialog.activeTab === 'explore' ? 'max-sm:hidden' : ''}">
				{#if docsDialog.activeTab !== 'explore'}<HowItWorks engine={docsDialog.engine} topic={discovery.topic} />{/if}
				<span class="hidden text-[11px] text-muted-foreground sm:inline">
					Choose a part on the board to explore it.
				</span>
				<Button variant="outline" size="sm" onclick={() => docsDialog.close()}>
					Close
				</Button>
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
