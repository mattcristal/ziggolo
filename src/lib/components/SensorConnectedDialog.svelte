<script lang="ts">
	import { Dialog } from 'bits-ui';
	import { engine } from '$lib/sim/engine.svelte';
	import { onboarding, type SensorPopupId } from '$lib/stores/onboarding.svelte';
	import { docsDialog } from '$lib/stores/docsDialog.svelte';
	import { Button } from '$lib/components/ui/button/index.js';

	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CheckIcon from '@lucide/svelte/icons/check';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import XIcon from '@lucide/svelte/icons/x';

	let lastSensor = $state<SensorPopupId>('bh1750');
	let sensor = $derived(onboarding.activePopup ?? lastSensor);
	let isLight = $derived(sensor === 'bh1750');
	let latest = $derived(engine.latest);
	let weatherReadings = $derived([
		{ label: 'Temperature', value: latest?.temp_c?.toFixed(1), unit: ' °C' },
		{ label: 'Humidity', value: latest?.hum_pct?.toFixed(0), unit: '%' },
		{ label: 'Air pressure', value: latest?.press_hpa?.toFixed(1), unit: ' hPa' },
	]);
	let address = $derived(isLight ? engine.bh1750Address : engine.bme280Address);
	let continueButton = $state<HTMLButtonElement | null>(null);

	$effect(() => {
		if (onboarding.activePopup) lastSensor = onboarding.activePopup;
	});

	function openFullDocs() {
		const target = sensor;
		onboarding.dismissPopup();
		docsDialog.open(target);
	}
</script>

<Dialog.Root
	open={onboarding.activePopup !== null}
	onOpenChange={(open) => {
		if (!open) onboarding.dismissPopup();
	}}
>
	<Dialog.Portal>
		<Dialog.Overlay
			class="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
		/>
		<Dialog.Content
			class="fixed top-1/2 left-1/2 z-50 grid max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-xl border border-border bg-background p-5 text-foreground shadow-2xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
			onOpenAutoFocus={(event) => {
				event.preventDefault();
				continueButton?.focus();
			}}
			onCloseAutoFocus={(event) => {
				const heading = document.getElementById('guided-setup-title');
				if (!docsDialog.isOpen && heading) {
					event.preventDefault();
					heading.focus();
				}
			}}
		>
			<div class="flex items-start gap-3">
				<span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
					<CheckIcon class="size-5" />
				</span>
				<div class="flex-1">
					<Dialog.Title class="text-xl leading-tight font-bold tracking-tight">
						{isLight ? 'Light sensor connected' : 'Weather sensor connected'}
					</Dialog.Title>
					<Dialog.Description class="mt-2 text-sm leading-relaxed text-muted-foreground">
						{isLight
							? 'Your board can now measure how bright the room is.'
							: 'Your board can now measure how warm and humid the air is, and how much pressure it exerts.'}
					</Dialog.Description>
				</div>
				<Dialog.Close
					class="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
					aria-label="Close sensor confirmation"
				>
					<XIcon class="size-4" />
				</Dialog.Close>
			</div>

			<div class="rounded-lg border border-border bg-muted/35 p-3">
				{#if isLight}
					<p class="text-sm text-muted-foreground">Room brightness</p>
					{#if latest?.lux != null}
						<p class="mt-1 text-xl font-semibold tabular-nums">
							{Math.round(latest.lux).toLocaleString()} lux
						</p>
					{:else}
						<p class="mt-1 text-sm text-muted-foreground">Waiting for the first reading…</p>
					{/if}
				{:else if latest?.bme280_ok}
					<dl class="flex flex-wrap gap-x-4 gap-y-2">
						{#each weatherReadings as reading (reading.label)}
							<div>
								<dt class="text-sm text-muted-foreground">{reading.label}</dt>
								<dd class="font-semibold tabular-nums">{reading.value}{reading.unit}</dd>
							</div>
						{/each}
					</dl>
				{:else}
					<p class="text-sm text-muted-foreground">Waiting for the first readings…</p>
				{/if}
			</div>

			<Button
				bind:ref={continueButton}
				class="min-h-11 justify-self-start whitespace-normal bg-amber-500 px-4 font-semibold text-zinc-950 hover:bg-amber-400"
				onclick={() => onboarding.dismissPopup()}
			>
				{isLight ? 'Experiment with light' : 'Continue'}
				<ArrowRightIcon />
			</Button>

			{#key sensor}
				<details class="group text-sm text-muted-foreground">
					<summary class="flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-sm py-1 font-medium hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
						<ChevronDownIcon class="size-4 group-open:rotate-180" />
						Technical details
					</summary>
					<p class="mt-2 leading-relaxed">
						{isLight ? 'BH1750' : 'BME280'} · I2C address 0x{address.toString(16).toUpperCase()}
					</p>
					<Button variant="outline" class="mt-2" onclick={openFullDocs}>Read sensor documentation</Button>
				</details>
			{/key}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
