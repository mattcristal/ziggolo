<script lang="ts">
	import BoardGraphic from './BoardGraphic.svelte';
	import { useEngine } from '../../sim/context';
	import { rgbToHex } from '../../sim/metrics';
	import { FIRMWARE_EXAMPLES } from '../../sim/presets';
	import { explainCycle, hex } from '../../learning/editor';
	import type { SymbolName } from '../../sim/firmwareParser';
	import { Button } from '../ui/button';
	import Sun from '@lucide/svelte/icons/sun';
	import Thermometer from '@lucide/svelte/icons/thermometer';
	let { selected }: { selected?: SymbolName } = $props();
	const board = useEngine();
	let cycle = $derived(board.latestCycle);
	let sample = $derived(cycle?.result.sample);
	let color = $derived(rgbToHex(board.neoPixel.r, board.neoPixel.g, board.neoPixel.b));
	let program = $derived(FIRMWARE_EXAMPLES.find(e => e.id === board.activeExampleId));
</script>

<section class="space-y-3 bg-muted/25 p-4 text-sm" aria-label="Live board preview">
	<div class="flex flex-wrap items-center justify-between gap-1">
		<h2 class="font-semibold">Live board</h2>
		<span class="flex items-center gap-2 font-mono text-xs">
			<span class="size-3 rounded-full ring-1 ring-foreground/10" style:background={color}></span>
			{color.toUpperCase()}
		</span>
	</div>
	<div class="mx-auto max-w-52">
		<BoardGraphic {color} sensors {selected} />
	</div>
	<div class="grid grid-cols-2 gap-2 text-xs">
		<span class="flex items-center gap-1.5"><Sun class="size-4 text-amber-600 dark:text-amber-400" />Light</span>
		<span class="flex items-center gap-1.5"><Thermometer class="size-4 text-sky-600 dark:text-sky-400" />Weather</span>
		<span class="font-mono">{sample?.lux == null ? '—' : sample.lux + ' lux'}</span>
		<span class="font-mono">{sample?.temp_c == null ? '—' : sample.temp_c + ' °C'}</span>
	</div>
	<div class="space-y-1 border-t pt-3 text-xs leading-relaxed">
		<p class="font-semibold" role="status">{program?.name} · {board.firmwareStatus}</p>
		{#if cycle}
			{#if sample && !sample.bh1750_ok}
				<p class="text-destructive">Light sensor unavailable. {board.bh1750Powered ? 'Check its address ' + hex(board.bh1750Address) + '.' : 'Check the first cable.'}</p>
			{/if}
			{#if sample && !sample.bme280_ok}
				<p class="text-destructive">Weather sensor unavailable. {board.bme280Powered ? 'Check its address ' + hex(board.bme280Address) + '.' : 'Check both cables.'}</p>
			{/if}
			<p>{explainCycle(cycle)}</p>
			<p class="flex items-center gap-2 text-muted-foreground">
				{#key board.lastI2CPulseAt}<span class="pulse size-2 rounded-full bg-emerald-500"></span>{/key}
				Checking every {cycle.config.pollIntervalMs} ms
			</p>
		{:else}
			<p>Waiting for the next board reading.</p>
		{/if}
	</div>
	<div class="flex flex-wrap gap-2">
		<Button href="/playground/environment" size="sm" variant="outline">Environment</Button>
		<Button href="/playground" size="sm" variant="ghost">My Board</Button>
	</div>
</section>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.pulse { animation: check 300ms ease-out; }
	}
	@keyframes check { from { box-shadow: 0 0 0 4px #10b98142; } }
</style>
