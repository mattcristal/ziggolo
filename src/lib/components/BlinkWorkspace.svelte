<script lang="ts">
	import { engine } from '$lib/sim/engine.svelte';
	import BlinkStatus from './BlinkStatus.svelte';
	import { Button } from './ui/button';
</script>

<section class="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h1 data-view-heading tabindex="-1" class="text-2xl font-bold tracking-tight outline-none sm:text-3xl">Blink LED</h1>
		<Button variant="outline" disabled={engine.serialDisconnecting} onclick={() => engine.disconnectSerial()}>Disconnect real board</Button>
	</div>
	<div class="grid items-center gap-6 rounded-xl border bg-card p-5 sm:grid-cols-2 sm:p-8">
		<BlinkStatus />
		<div class="space-y-3">
			<h2 class="font-semibold">How Blink works</h2>
			<p class="text-sm leading-relaxed">The board controls the red light through pin 7. A 1 turns it on and a 0 turns it off. The loop repeats as long as the board has power.</p>
			<pre class="rounded-lg bg-[#101827] p-4 text-xs leading-6 text-slate-100 sm:text-sm">while (true) {'{'}
    pins.led.put(1);
    time.sleep_ms(500);
    pins.led.put(0);
    time.sleep_ms(500);
{'}'}</pre>
			<p class="text-sm text-muted-foreground">This simplified loop shows the timing. The installed program also sends updates over USB.</p>
		</div>
	</div>
	<details class="overflow-hidden rounded-xl border">
		<summary class="cursor-pointer p-4 font-medium">Explore Blink on a practice board</summary>
		<p class="px-4 pb-4 text-sm text-muted-foreground">Change the delay and compare the rhythm. Your real Feather keeps running at its original speed.</p>
		{#await import('./editor/BlinkGuide.svelte')}
			<p role="status" class="p-4">Loading Blink LED…</p>
		{:then { default: BlinkGuide }}
			<BlinkGuide />
		{:catch}
			<p role="alert" class="p-4">The Blink LED could not load. Check your connection and reload the page.</p>
		{/await}
	</details>
	<details class="rounded-xl border">
		<summary class="cursor-pointer p-4 font-medium">USB messages</summary>
		{#await import('./SerialConsole.svelte')}
			<p role="status" class="p-4">Loading Serial Console…</p>
		{:then { default: SerialConsole }}
			<SerialConsole />
		{:catch}
			<p role="alert" class="p-4">The Serial Console could not load. Check your connection and reload the page.</p>
		{/await}
	</details>
</section>
