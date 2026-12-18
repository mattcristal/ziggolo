<script lang="ts">
	import { useEngine } from '$lib/sim/context';
	import { discoveries } from '$lib/learning/hardware';
	import type { HardwareDocTopicId } from '$lib/data/hardwareDocs';
	import { Button } from '$lib/components/ui/button/index.js';
	import HardDriveUploadIcon from '@lucide/svelte/icons/hard-drive-upload';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import CableIcon from '@lucide/svelte/icons/cable';
	import PlugIcon from '@lucide/svelte/icons/plug';
	import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';

	const engine = useEngine();
	let { openDoc, bhMismatch, bmeMismatch }: {
		openDoc: (topic: HardwareDocTopicId) => void;
		bhMismatch: boolean;
		bmeMismatch: boolean;
	} = $props();
	const topics = Object.keys(discoveries) as HardwareDocTopicId[];
</script>

<details class="border-t px-4 py-2 text-sm">
	<summary class="w-fit cursor-pointer py-2 font-semibold">Explore the hardware</summary>
	<div class="grid grid-cols-2 gap-2 pb-2 sm:grid-cols-3">
		{#each topics as topic}
			<Button variant="outline" class="h-auto min-h-11 whitespace-normal" aria-haspopup="dialog"
				onclick={() => openDoc(topic)}>{discoveries[topic].name}</Button>
		{/each}
	</div>
</details>
<div
	class="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/25 px-3.5 py-2.5"
>
	<div class="flex flex-wrap items-center gap-1.5">
		<span
			class="mr-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
		>
			Bench Controls:
		</span>

		<Button
			variant="outline"
			size="xs"
			onclick={() => engine.toggleUsbPower()}
			aria-pressed={engine.usbConnected}
			class="h-auto min-h-9 max-w-full py-1 font-mono text-xs whitespace-normal {engine.usbConnected
				? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
				: 'border-amber-500/45 bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:text-amber-300'}"
		>
			<PlugIcon class="size-3" />
			<span>Virtual board power · {engine.usbConnected ? 'On' : 'Off'}</span>
		</Button>

		<Button
			variant="outline"
			size="xs"
			onclick={() => engine.toggleCable1()}
			aria-pressed={engine.cable1Connected}
			class="h-auto min-h-9 max-w-full py-1 font-mono text-xs whitespace-normal {engine.cable1Connected
				? 'border-sky-500/35 bg-sky-500/10 text-sky-700 hover:bg-sky-500/20 dark:text-sky-300'
				: 'border-rose-500/40 bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300'}"
		>
			<CableIcon class="size-3" />
			<span>Light sensor cable · {engine.cable1Connected ? 'Connected' : 'Disconnected'}</span>
		</Button>

		<Button
			variant="outline"
			size="xs"
			onclick={() => engine.toggleCable2()}
			aria-pressed={engine.cable2Connected}
			class="h-auto min-h-9 max-w-full py-1 font-mono text-xs whitespace-normal {engine.cable2Connected
				? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
				: 'border-rose-500/40 bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300'}"
		>
			<CableIcon class="size-3" />
			<span>Weather sensor cable · {engine.cable2Connected ? 'Connected' : 'Disconnected'}</span>
		</Button>

		<Button
			variant="outline"
			size="xs"
			onclick={() => engine.toggleBH1750Address()}
			class="min-h-9 font-mono text-xs {bhMismatch && engine.parsedConfig.mode !== 'scan' ? 'motion-confirm' : ''} {bhMismatch
				? 'border-amber-500/50 bg-amber-500/15 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300'
				: ''}"
		>
			<SlidersHorizontalIcon class="size-3" />
			<span>BH1750: 0x{engine.bh1750Address.toString(16).toUpperCase()}</span>
		</Button>

		<Button
			variant="outline"
			size="xs"
			onclick={() => engine.toggleBME280Address()}
			class="min-h-9 font-mono text-xs {bmeMismatch && engine.parsedConfig.mode !== 'scan' ? 'motion-confirm' : ''} {bmeMismatch
				? 'border-amber-500/50 bg-amber-500/15 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300'
				: ''}"
		>
			<SlidersHorizontalIcon class="size-3" />
			<span>BME280: 0x{engine.bme280Address.toString(16).toUpperCase()}</span>
		</Button>
	</div>

	<Button
		variant="outline"
		size="xs"
		disabled={!engine.usbConnected}
		onclick={() => (engine.bootloaderMode ? engine.flashAndRun() : engine.enterBootloader())}
		class="h-auto min-h-9 max-w-full py-1 font-mono text-xs whitespace-normal {engine.bootloaderMode
			? 'border-amber-500/45 bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:text-amber-300'
			: 'border-sky-500/35 bg-sky-500/10 text-sky-700 hover:bg-sky-500/20 dark:text-sky-300'}"
	>
		{#if engine.bootloaderMode}
			<ZapIcon class="size-3" />
			<span>Flash &amp; Exit UF2</span>
		{:else}
			<HardDriveUploadIcon class="size-3" />
			<span>BOOTSEL + RESET (UF2)</span>
		{/if}
	</Button>
</div>
