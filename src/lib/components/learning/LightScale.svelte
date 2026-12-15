<script lang="ts">
	import { untrack } from 'svelte';
	import { crossedThreshold } from '../threshold';
	import { formatLux, LIGHT_SLIDER_MAX, luxToSlider } from '$lib/data/lightEnvironment';

	let { limit, measured }: { limit: number; measured: number | null } = $props();
	let previous = $state<number>();
	let crossings = $state(0);
	$effect(() => {
		const next = measured;
		const threshold = limit;
		if (next === null) return;
		untrack(() => {
			if (crossedThreshold(previous, next, threshold)) crossings++;
			previous = next;
		});
	});
	const position = (lux: number) => luxToSlider(lux) / LIGHT_SLIDER_MAX * 100 + '%';
</script>

<div class="space-y-2 py-2 text-xs tabular-nums" aria-hidden="true">
	<div class="relative mx-2 h-1 rounded-full bg-muted-foreground/25">
		<span class="marker absolute top-1/2 size-3 -translate-1/2 rounded-full bg-amber-500 ring-2 ring-background"
			class:invisible={measured === null} style:left={position(measured ?? previous ?? 0)}></span>
		<span class="marker absolute top-1/2 h-5 w-0.5 -translate-1/2 bg-foreground" style:left={position(limit)}>
			{#if crossings}
				{#key crossings}
					<span class="limit absolute inset-0 bg-amber-500"></span>
				{/key}
			{/if}
		</span>
	</div>
	<div class="flex flex-wrap justify-between gap-2">
		<span class="flex items-center gap-2"><span class="size-2 rounded-full bg-amber-500"></span>Sensor · {measured === null ? 'Waiting' : formatLux(measured)}</span>
		<span class="flex items-center gap-2"><span class="h-3 w-0.5 bg-foreground"></span>Limit · {formatLux(limit)}</span>
	</div>
</div>

<style>
	.limit { opacity: 0; }
	@media (prefers-reduced-motion: no-preference) {
		.marker { transition: left var(--motion-ui) var(--ease-settle); }
		.limit { animation: cross var(--motion-confirm) ease-out forwards; }
	}
	@keyframes cross {
		40% { opacity: 1; box-shadow: 0 0 0 6px #f59e0b40; }
		to { opacity: 0; }
	}
</style>
