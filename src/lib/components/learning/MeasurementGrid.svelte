<script lang="ts">
	import type { TelemetrySample } from '$lib/sim/types';
	let { sample, powered = true, wide = false }: { sample: TelemetrySample | null; powered?: boolean; wide?: boolean } = $props();
	const fields = [
		['Light', 'lux', 'lux'], ['Temperature', 'temp_c', '°C'],
		['Humidity', 'hum_pct', '%'], ['Pressure', 'press_hpa', 'hPa']
	] as const;
</script>

<dl class="grid grid-cols-2 gap-3 tabular-nums {wide ? 'sm:grid-cols-4' : ''}">
	{#each fields as [name, field, unit]}
		{@const value = sample?.[field]}
		<div>
			<dt class="text-xs text-slate-300">{name}</dt>
			<dd class="font-semibold">{!powered ? 'Off' : value == null ? 'No reply' : value + ' ' + unit}</dd>
		</div>
	{/each}
</dl>
