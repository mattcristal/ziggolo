<script lang="ts">
	import { integerView, type IntegerWidth } from '$lib/learning/memory';

	const sizes = [8, 16] as const;
	let width = $state<IntegerWidth>(8);
	let value = $state<number | undefined>(128);
	let view = $derived(integerView(value, width));
</script>

<p>How much room does a light reading need? In Zig, <code>u</code> means unsigned, so we can store zero and positive whole numbers. The number after <code>u</code> tells us how many bits we have. Eight bits make one byte.</p>
<div class="flex flex-wrap items-end gap-3">
	<label class="font-medium">Reading in lux
		<input class="mt-1 block h-11 w-32 rounded-lg border bg-background px-3 font-mono" type="number" min="0" max="65535" step="1"
			bind:value aria-invalid={!view} aria-describedby="integer-result" />
	</label>
	<div class="flex flex-wrap gap-1" role="group" aria-label="Try a reading">
		{#each [255, 256, 640] as preset}
			<button class="min-h-11 rounded-lg bg-muted px-3 font-medium hover:bg-accent" onclick={() => value = preset}>Try {preset}</button>
		{/each}
	</div>
</div>
<div class="space-y-4 rounded-xl bg-[#111c30] p-3 text-white sm:p-5">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<code class="text-sm sm:text-base">const lux: <strong class="text-orange-300">u{width}</strong> = {view ? value : '…'};</code>
		<div class="flex gap-1" role="group" aria-label="Zig number type">
			{#each sizes as size}
				<button class="min-h-10 rounded-lg bg-white/10 px-3 font-mono font-bold aria-pressed:bg-orange-400 aria-pressed:text-slate-950"
					aria-pressed={width === size} onclick={() => width = size}>u{size}</button>
			{/each}
		</div>
	</div>
	{#if view}
		{#each view.bytes as byte}
			<div>
				<p class="mb-1 text-xs {byte.extra ? 'text-orange-300' : 'text-slate-300'}">
					{byte.extra ? 'Outside u8 · extra space needed' : byte.places[7] === 1 ? 'First byte · bits 0–7' : 'Second byte · bits 8–15'}
				</p>
				<div class="grid gap-1 sm:gap-2 {byte.places[7] === 1 ? 'grid-cols-8' : 'grid-cols-4 sm:grid-cols-8'}">
					{#each byte.places as place, i}
						<button class="rounded-md bg-white/10 py-2 font-mono hover:bg-white/20 aria-pressed:bg-orange-400 aria-pressed:text-slate-950"
							class:opacity-70={byte.extra && byte.binary[i] === '0'}
							aria-label="Bit worth {place}" aria-pressed={byte.binary[i] === '1'}
							onclick={() => value = (value ?? 0) ^ place}>
							<strong class="block text-xl">{byte.binary[i]}</strong>
							<span class="block text-xs">{place}</span>
						</button>
					{/each}
				</div>
			</div>
		{/each}
		<p class="text-center font-mono text-sm text-orange-200">{view.bytes.flatMap(b => b.places.filter((_, i) => b.binary[i] === '1')).join(' + ') || '0'} = {value}</p>
	{/if}
</div>
<div id="integer-result" role="status" class="border-l-2 border-orange-500 pl-3">
	{#if !view}
		Enter a whole number from 0 to 65,535 for this experiment.
	{:else if !view.fits}
		<strong>{value} needs {view.needed} bits.</strong> Eight bits give 256 combinations. Counting from zero makes 255 the largest. Zig would reject this line before the program runs. Choose <code>u16</code> to keep the same reading.
	{:else if width === 16}
		<strong>{value} fits in two bytes.</strong> A <code>u16</code> holds 0 through 65,535.
		{#if view.needed > 8}The extra byte holds the bits that wouldn’t fit in <code>u8</code>.{:else}This reading also fits in one byte. Try 640 lux.{/if}
	{:else}
		<strong>{value} fits in one byte.</strong> {value === 255 ? 'All eight bits are on. What happens if you add one? Try 256.' : 'Switch a bit to add or remove its value. Can you turn on all eight bits to make 255?'}
	{/if}
</div>
