<script lang="ts">
	import { Dialog } from 'bits-ui';
	import { engine } from '$lib/sim/engine.svelte';
	import { onboarding, type SensorPopupId } from '$lib/stores/onboarding.svelte';
	import { docsDialog } from '$lib/stores/docsDialog.svelte';
	import { HARDWARE_DOC_MAP } from '$lib/data/hardwareDocs';
	import { HARDWARE_TOPIC_ICONS } from '$lib/data/hardwareIcons';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';

	import XIcon from '@lucide/svelte/icons/x';
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';

	let displaySensor = $state<SensorPopupId>('bh1750');

	$effect(() => {
		if (onboarding.activePopup) {
			displaySensor = onboarding.activePopup;
		}
	});

	let isOpen = $derived(onboarding.activePopup !== null);
	let doc = $derived(HARDWARE_DOC_MAP[displaySensor]);
	let SensorIcon = $derived(HARDWARE_TOPIC_ICONS[displaySensor].icon);

	let liveLux = $derived(engine.latest?.lux ?? engine.env.lux);
	let liveTemp = $derived(engine.latest?.temp_c ?? engine.env.tempC);
	let liveHum = $derived(engine.latest?.hum_pct ?? engine.env.humPct);
	let livePress = $derived(engine.latest?.press_hpa ?? engine.env.pressHpa);

	let sensorAddrHex = $derived(
		displaySensor === 'bh1750'
			? `0x${engine.bh1750Address.toString(16).toUpperCase()}`
			: `0x${engine.bme280Address.toString(16).toUpperCase()}`
	);

	let luxDescriptor = $derived.by(() => {
		if (liveLux < 80) return 'Dark / Low Light';
		if (liveLux < 350) return 'Dim Indoor';
		if (liveLux < 1200) return 'Office Lighting';
		if (liveLux < 8000) return 'Bright Daylight';
		return 'Direct Sunlight';
	});

	function handleOpenChange(nextOpen: boolean) {
		if (!nextOpen) {
			onboarding.dismissPopup();
		}
	}

	function openFullDocs() {
		const target = displaySensor;
		onboarding.dismissPopup();
		docsDialog.open(target);
	}
</script>

<Dialog.Root open={isOpen} onOpenChange={handleOpenChange}>
	<Dialog.Portal>
		<Dialog.Overlay
			class="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
		/>
		<Dialog.Content
			class="fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-border bg-background text-foreground shadow-2xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
		>
			<!-- Header -->
			<div class="flex items-start justify-between gap-3 border-b border-border bg-muted/25 px-5 py-4">
				<div class="flex items-start gap-3">
					<span
						class="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg border {doc.accentClass}"
					>
						<SensorIcon class="size-5" />
					</span>
					<div>
						<div class="flex flex-wrap items-center gap-1.5">
							<Badge
								variant="outline"
								class="gap-1 border-emerald-500/40 bg-emerald-500/12 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
							>
								<ShieldCheckIcon class="size-3" />
								<span>Connected on I2C1</span>
							</Badge>
							<Badge
								variant="outline"
								class="font-mono text-[10px] font-semibold {doc.accentClass}"
							>
								I2C {sensorAddrHex}
							</Badge>
							{#if displaySensor === 'bme280'}
								<Badge variant="secondary" class="font-mono text-[10px]">
									Chip ID 0x60
								</Badge>
							{/if}
						</div>
						<Dialog.Title class="mt-1.5 text-base font-bold tracking-tight sm:text-lg">
							{doc.title}
						</Dialog.Title>
						<Dialog.Description class="mt-0.5 text-xs text-muted-foreground">
							{doc.subtitle}
						</Dialog.Description>
					</div>
				</div>

				<Dialog.Close
					class="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
					aria-label="Close sensor connected popup"
				>
					<XIcon class="size-4" />
				</Dialog.Close>
			</div>

			<!-- Body -->
			<div class="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
				<!-- Live Reading Strip -->
				<div class="rounded-lg border border-border bg-muted/35 p-3">
					<div class="mb-2 flex items-center justify-between gap-2">
						<span class="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
							<span class="size-2 animate-pulse rounded-full bg-emerald-500 shadow-[0_0_6px_#10b981]"></span>
							Live Reading from Virtual Bus
						</span>
						<span class="font-mono text-[10px] text-muted-foreground">
							3.3 V STEMMA QT · GP2/GP3
						</span>
					</div>

					{#if displaySensor === 'bh1750'}
						<div class="flex flex-wrap items-baseline justify-between gap-2">
							<div class="flex items-baseline gap-2">
								<span
									class="font-mono text-2xl font-bold tabular-nums"
									style:color="var(--telemetry-lux)"
								>
									{Math.round(liveLux).toLocaleString()} lx
								</span>
								<span class="text-xs font-medium text-muted-foreground">
									{luxDescriptor}
								</span>
							</div>
							<span class="rounded-md bg-background/80 px-2 py-0.5 font-mono text-[11px] text-muted-foreground ring-1 ring-border">
								2-byte read ÷ 1.2
							</span>
						</div>
					{:else}
						<div class="grid grid-cols-3 gap-2">
							<div class="rounded-md border border-border/70 bg-background/70 px-2.5 py-2">
								<div class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
									Temp
								</div>
								<div
									class="mt-0.5 font-mono text-base font-bold tabular-nums"
									style:color="var(--telemetry-temp)"
								>
									{liveTemp.toFixed(1)}°C
								</div>
							</div>
							<div class="rounded-md border border-border/70 bg-background/70 px-2.5 py-2">
								<div class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
									Humidity
								</div>
								<div
									class="mt-0.5 font-mono text-base font-bold tabular-nums"
									style:color="var(--telemetry-hum)"
								>
									{liveHum.toFixed(0)}%
								</div>
							</div>
							<div class="rounded-md border border-border/70 bg-background/70 px-2.5 py-2">
								<div class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
									Pressure
								</div>
								<div
									class="mt-0.5 font-mono text-base font-bold tabular-nums"
									style:color="var(--telemetry-press)"
								>
									{livePress.toFixed(1)} <span class="text-[11px] font-normal">hPa</span>
								</div>
							</div>
						</div>
					{/if}
				</div>

				<!-- Plain-English Summary -->
				<p class="text-xs leading-relaxed text-foreground/90 sm:text-[13px]">
					{doc.summary}
				</p>

				<!-- Key Specs Grid -->
				<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
					{#each doc.stats as stat}
						<div class="rounded-lg border border-border/75 bg-muted/25 px-2.5 py-2">
							<div class="text-[9.5px] font-semibold uppercase tracking-wider text-muted-foreground">
								{stat.label}
							</div>
							<div class="mt-0.5 truncate font-mono text-xs font-bold text-foreground">
								{stat.value}
							</div>
						</div>
					{/each}
				</div>

				<!-- Quick Highlights -->
				<div class="flex flex-col gap-2">
					{#each doc.highlights.slice(0, 2) as item}
						<div class="flex items-start gap-2 rounded-lg border border-border/60 bg-card px-3 py-2 text-xs">
							<SparklesIcon class="mt-0.5 size-3.5 shrink-0 text-amber-500" />
							<div>
								<span class="font-semibold text-foreground">{item.title}:</span>
								<span class="text-muted-foreground"> {item.detail}</span>
							</div>
						</div>
					{/each}
				</div>
			</div>

			<!-- Footer Actions -->
			<div class="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30 px-5 py-3">
				<Button variant="outline" size="sm" onclick={openFullDocs}>
					<BookOpenIcon class="size-3.5" />
					<span>Read Full Docs</span>
				</Button>

				<Button
					size="sm"
					onclick={() => onboarding.dismissPopup()}
					class="bg-amber-500 font-semibold text-zinc-950 shadow-xs hover:bg-amber-400"
				>
					<span>
						{displaySensor === 'bh1750'
							? 'Next: Test the Light Sensor'
							: 'Next: Explore Your Rig'}
					</span>
					<ArrowRightIcon class="size-3.5" />
				</Button>
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
