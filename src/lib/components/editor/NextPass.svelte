<script lang="ts">
	import { untrack } from 'svelte';
	import { ledColor } from '$lib/learning/howItWorks';
	import { nextPass, type Walkthrough } from '$lib/learning/followCode';
	import { Button } from '../ui/button';

	let { current, apply, cancel }: { current: Walkthrough; apply: (next: Walkthrough) => void; cancel: () => void } = $props();
	let room = $state(untrack(() => ({ ...current.cycle.result.sampled })));
	let cable = $state<Parameters<typeof nextPass>[2]>('same');
	let error = $state('');
	const fields = [
		['lux', 'Brightness', 0, 65535, 'lux'], ['tempC', 'Temperature', -40, 85, '°C'],
		['humPct', 'Humidity', 0, 100, '%'], ['pressHpa', 'Pressure', 300, 1100, 'hPa']
	] as const;

	function run() {
		const next = nextPass(current, room, cable);
		if (typeof next === 'string') error = next;
		else apply(next);
	}
</script>

<form class="mx-auto w-full max-w-2xl space-y-4 overflow-auto p-4 sm:p-6" onsubmit={event => { event.preventDefault(); run(); }}>
	<h3 class="text-xl font-semibold">What will change on the next pass?</h3>
	<p>The last pass produced a {ledColor(current.cycle).name.toLowerCase()} LED. Try another room or change the cables. The example code and your board stay unchanged.</p>
	{#if current.cycle.config.mode !== 'scan'}
		<div class="grid gap-3 sm:grid-cols-2">
			{#each fields as [key, name, min, max, unit]}
				<label class="block">{name} ({unit})
					<input type="number" {min} {max} step="any" required class="mt-1 block h-10 w-full rounded-md border bg-background px-2" bind:value={room[key]} />
				</label>
			{/each}
		</div>
		<div class="flex flex-wrap gap-2">
			<Button type="button" variant="outline" onclick={() => { room.lux = 25; room.tempC = 20; }}>Cool night</Button>
			<Button type="button" variant="outline" onclick={() => { room.lux = 25; room.tempC = 35; }}>Hot night</Button>
		</div>
	{/if}
	<label class="block">Sensor cables
		<select class="mt-1 block h-10 w-full rounded-md border bg-background px-2" bind:value={cable}>
			<option value="same">Keep current connections</option>
			<option value="none">Unplug both</option>
			<option value="light">Connect light only</option>
			<option value="both">Connect both</option>
		</select>
	</label>
	{#if error}<p role="alert">{error}</p>{/if}
	<div class="flex flex-wrap gap-2">
		<Button type="submit" class="ziggolo-primary">Run next pass</Button>
		<Button type="button" variant="outline" onclick={cancel}>Cancel</Button>
	</div>
</form>
