<script lang="ts">
	import { untrack } from 'svelte';
	import { encodeNumber, numberTypes, type NumberType } from '$lib/learning/values';
	import { Button } from '../ui/button';
	import ValueBytes from './ValueBytes.svelte';

	let { initial }: { initial: number } = $props();
	let value = $state<number | undefined>(untrack(() => initial));
	let type = $state<NumberType>('f32');
	let fixed = $state(false);
	let first = $state<number>();
	let current = $state<number>();
	let result = $derived(encodeNumber(value, type));
	let size = $derived(Number(type.slice(1)) / 8);
	let blocked = $derived(fixed && current !== undefined);
	function reset() {
		first = current = undefined;
	}
</script>

<p>Start with a light reading. Save it, then try a different number. A variable (<code>var</code>) can change. A constant (<code>const</code>) keeps its first value in this example.</p>
<div class="flex flex-wrap items-end gap-3">
	<label>Can it change?
		<select class="mt-1 block h-10 rounded-lg border bg-background px-2 font-mono" bind:value={fixed} onchange={reset}>
			<option value={false}>var</option><option value={true}>const</option>
		</select>
	</label>
	<label>Number type
		<select class="mt-1 block h-10 rounded-lg border bg-background px-2 font-mono" bind:value={type} onchange={reset}>
			{#each numberTypes as name}<option>{name}</option>{/each}
		</select>
	</label>
	<label>New value
		<input class="mt-1 block h-10 w-32 rounded-lg border bg-background px-2" type="number" step="any" bind:value aria-invalid={!result.bytes} />
	</label>
	<Button class="ziggolo-primary min-h-10" disabled={!result.bytes || blocked} onclick={() => {
		first ??= value;
		current = value;
	}}>{current === undefined ? 'Save value' : 'Update value'}</Button>
	<Button variant="outline" onclick={reset}>Clear memory</Button>
</div>
<div class="flex flex-wrap items-center gap-2">
	{#each [-5, 23.4, 255, 256, 640] as preset}
		<Button size="sm" variant="outline" onclick={() => value = preset}>Try {preset}</Button>
	{/each}
</div>
<p>Choose <code>u</code> for whole numbers starting at zero, <code>i</code> for whole numbers that can also be negative, or <code>f32</code> for decimals. Changing either menu starts a new example.</p>
<div class="space-y-2 rounded-xl bg-muted/60 p-4">
	<code class="block break-all">{fixed ? 'const' : 'var'} reading: {type} = {first ?? '…'};</code>
	{#if current !== undefined && current !== first}<code class="block">reading = {current};</code>{/if}
	<p class="text-xs font-medium">Sample memory · {current === undefined ? 0 : size} of 8 bytes used</p>
	<div class="grid grid-cols-8 gap-1" aria-hidden="true">
		{#each Array(8) as _, i}<span class="h-4 rounded-sm {current !== undefined && i < size ? 'bg-orange-500' : 'bg-muted-foreground/20'}"></span>{/each}
	</div>
	{#if current !== undefined}<ValueBytes {type} value={current} />{/if}
	<p role="status">{blocked ? 'This constant still holds ' + current + '. Clear memory to start again or switch to var.' :
		result.error ?? (current === undefined ? 'Save a value to see its bytes.' : 'Updating the value reuses the same space.')}</p>
</div>
<p>Can you store −5 in one byte? Try <code>u8</code> and then <code>i8</code>. Signed integers use the leftmost bit for the sign. In two’s complement, all eight bits set means −1.</p>
