<script lang="ts">
	import { encodeNumber, type NumberType } from '$lib/learning/values';
	let { type, value }: { type: NumberType; value: number } = $props();
	let result = $derived(encodeNumber(value, type));
</script>

{#if result.bytes}
	<div class="space-y-2 rounded-xl bg-[#111c30] p-3 text-xs text-white">
		<p class="font-medium">{type} · {result.bytes.length} {result.bytes.length === 1 ? 'byte' : 'bytes'}{result.bytes.length > 1 ? ' · Low byte first' : ''}</p>
		<div class="flex flex-wrap gap-2 font-mono">
			{#each result.bytes as byte, i}
				<div class="grow rounded-lg bg-white/10 p-2 text-center">
					<p class="text-slate-300">+{i} · {byte.hex}</p>
					<p class="mt-1 text-sm font-bold tracking-wider text-orange-300">{byte.binary}</p>
				</div>
			{/each}
		</div>
		{#if result.stored !== value}<p>Stored as {result.stored}. A 32-bit floating-point number can only approximate some decimals.</p>{/if}
	</div>
{:else}
	<p class="text-sm">{result.error}</p>
{/if}
