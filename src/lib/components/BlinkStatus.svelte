<script lang="ts">
	import { engine, ZiggoloEngine } from '$lib/sim/engine.svelte';
	import { provideEngine } from '$lib/sim/context';
	import BoardGraphic from './editor/BoardGraphic.svelte';

	const diagram = provideEngine(new ZiggoloEngine(true));
	let now = $state(Date.now());
	let sample = $derived(engine.latest);
	let stale = $derived(sample && now - sample.timestamp > 3000);
	let led = $derived(!stale && sample?.source === 'serial' && sample.program === 'blink' ? sample.led : null);

	$effect(() => {
		const timer = setInterval(() => now = Date.now(), 500);
		return () => clearInterval(timer);
	});
	$effect(() => { diagram.redLedOn = led === true; });
</script>

<div class="space-y-3">
	<div class="mx-auto max-w-72"><BoardGraphic color="#202331" /></div>
	{#if led === null}
		<p role="status" class="rounded-lg bg-muted p-3 text-sm">
			{#if stale}Blink updates have paused. Check the USB cable and reconnect.
			{:else if sample}This board isn’t reporting Blink. Disconnect and install ziggolo-blink.uf2 to use the board alone.
			{:else}USB connected. Waiting for Blink. If the light stays still, check the selected port and the installed program.{/if}
		</p>
	{:else}
		<div class="flex items-center justify-center gap-2 font-medium">
			<span class="size-3 rounded-full {led ? 'bg-red-500 shadow-[0_0_10px_#ef4444]' : 'bg-slate-500'}"></span>
			Red LED {led ? 'on' : 'off'}
		</div>
		<p class="text-sm leading-relaxed">Watch the red light near the USB socket. The Feather reports each change here. Half a second on and half a second off make one full blink every second.</p>
	{/if}
</div>
