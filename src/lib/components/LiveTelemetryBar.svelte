<script lang="ts">
	import { engine } from '$lib/sim/engine.svelte';
	import { rgbToHex } from '$lib/sim/metrics';
	import { onboarding } from '$lib/stores/onboarding.svelte';
	import type { PageTab } from './SidebarNav.svelte';
	import AlertTriangleIcon from '@lucide/svelte/icons/triangle-alert';
	import HardDriveUploadIcon from '@lucide/svelte/icons/hard-drive-upload';
	import PowerIcon from '@lucide/svelte/icons/power';

	interface Props {
		onNavigate: (page: PageTab, consoleTab?: 'serial' | 'i2c') => void;
	}

	let { onNavigate }: Props = $props();

	let neoHex = $derived(rgbToHex(engine.neoPixel.r, engine.neoPixel.g, engine.neoPixel.b));
	let tempVal = $derived(engine.latest?.temp_c);
	let luxVal = $derived(engine.latest?.lux);
</script>

<div class="hidden items-center gap-1.5 sm:flex">
	{#if !engine.usbConnected}
		<button
			type="button"
			onclick={() => onNavigate('workbench')}
			title="Board is powered off — plug in USB-C on the Hardware Bench"
			class="inline-flex h-8 items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 font-mono text-[11px] font-semibold text-amber-800 transition-colors hover:bg-amber-500/20 dark:text-amber-300"
		>
			<PowerIcon class="size-3.5" />
			<span>Board Off</span>
		</button>
	{:else if engine.bootloaderMode}
		<button
			type="button"
			onclick={() => onNavigate('workbench')}
			title="RP2350 is in UF2 Bootloader mode — click to open Hardware Bench"
			class="inline-flex h-8 items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/10 px-2.5 font-mono text-[11px] font-semibold text-sky-700 transition-colors hover:bg-sky-500/20 dark:text-sky-300"
		>
			<HardDriveUploadIcon class="size-3.5" />
			<span>UF2 Bootloader</span>
		</button>
	{:else if engine.lastI2CError && !onboarding.suppressAssemblyFaults}
		<button
			type="button"
			onclick={() => onNavigate('console', 'i2c')}
			title={engine.lastI2CError}
			class="inline-flex h-8 items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-2.5 font-mono text-[11px] font-semibold text-rose-700 transition-colors hover:bg-rose-500/20 dark:text-rose-300"
		>
			<AlertTriangleIcon class="size-3.5" />
			<span>I2C1 NACK</span>
		</button>
	{/if}

	<button
		type="button"
		onclick={() => onNavigate('dashboard')}
		title="Live RP2350 LED & sensor telemetry — click to open Sensor Dashboard"
		class="hidden h-8 items-center gap-2.5 rounded-full border border-border/80 bg-muted/40 px-3 font-mono text-[11px] transition-colors hover:border-border hover:bg-muted/75 xl:inline-flex"
	>
		<!-- NeoPixel + LED D7 indicators -->
		<span
			class="inline-flex items-center gap-1.5"
			title={engine.usbConnected
				? `NeoPixel GP21 (${neoHex.toUpperCase()}) & Red LED GP7`
				: 'Board unpowered'}
		>
			<span
				class="size-2.5 rounded-full ring-1 ring-black/15 dark:ring-white/20"
				style={engine.usbConnected
					? `background-color: ${neoHex}; box-shadow: 0 0 7px ${neoHex};`
					: 'background-color: #475569;'}
			></span>
			<span
				class="size-2 rounded-full transition-colors {engine.usbConnected && engine.redLedOn
					? 'bg-rose-500 shadow-[0_0_6px_#f43f5e]'
					: 'bg-muted-foreground/30'}"
			></span>
		</span>

		<span class="h-3 w-px bg-border"></span>

		<!-- BME280 Temp -->
		<span class="tabular-nums font-semibold" style:color="var(--telemetry-temp)">
			{tempVal != null ? `${tempVal.toFixed(1)}°C` : '— °C'}
		</span>

		<span class="text-muted-foreground/50">·</span>

		<!-- BH1750 Lux -->
		<span class="tabular-nums font-semibold" style:color="var(--telemetry-lux)">
			{luxVal != null ? `${Math.round(luxVal).toLocaleString()} lx` : '— lx'}
		</span>
	</button>
</div>
