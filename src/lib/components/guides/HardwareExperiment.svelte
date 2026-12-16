<script lang="ts">
	import { onDestroy } from 'svelte';
	import { discoveries, changeCable, practiceBoard } from '$lib/learning/hardware';
	import { channels } from '$lib/learning/activities';
	import { ledColor } from '$lib/learning/howItWorks';
	import { provideEngine } from '$lib/sim/context';
	import type { HardwareDocTopicId } from '$lib/data/hardwareDocs';
	import { Button } from '../ui/button';
	import HowItWorks from '../HowItWorks.svelte';
	import MeasurementGrid from '../learning/MeasurementGrid.svelte';
	import PinExperiment from './PinExperiment.svelte';

	let { topic, compact = false }: { topic: HardwareDocTopicId; compact?: boolean } = $props();
	const board = provideEngine(practiceBoard());
	onDestroy(() => board.destroy());
	let activity = $derived(discoveries[topic]);
	let data = $state(true);
	let sample = $derived(board.usbConnected ? board.latest : null);
	let color = $derived(sample?.neopixel);
	let cycle = $derived(board.latestCycle);
	let reason = $derived.by(() => {
		if (!board.usbConnected) return 'Without USB power the program stops and both sensors lose power. Reconnect to restart the saved program.';
		if (!board.running) return 'The program is paused. The last reading and light stay fixed even if the room changes.';
		if (topic === 'usb_hstx') return data ? 'Separate wires carry power and messages. The computer can receive readings.' :
			'The board still has power and keeps measuring. The missing data wires prevent messages from reaching the computer.';
		if (!board.cable1Connected) return 'The first cable feeds both sensors. Neither can answer. Pink means both readings are missing.';
		if (board.bh1750AddrHigh) return 'The light sensor listens at 0x5C. The board still asks at 0x23, so it gets no light reading.' +
			(board.cable2Connected ? ' The weather sensor still answers.' : ' The last cable is open too, so both readings are missing.');
		if (!board.cable2Connected) return 'Only the last cable is open. The light reading still arrives, but the weather readings are missing.';
		if (cycle?.result.decision.rule === 'heat') return 'The temperature reached 28 °C. The program checks for heat first, so red takes priority.';
		if (cycle?.result.decision.rule === 'dark') return 'The sensor measured less than 80 lux. The board chose purple for darkness.';
		return 'Both sensors answered. The room is below 28 °C and bright enough for a green light.';
	});
</script>

<section class="space-y-4 text-sm leading-relaxed">
	{#if !compact}
		<h3 class="text-xl font-semibold">{activity.name}</h3>
		<p>{activity.task}</p>
	{/if}
	<p class="text-xs text-muted-foreground">Separate practice model · Your board and code stay unchanged.</p>
	{#if topic === 'gpio'}
		<PinExperiment />
	{:else}
		<div class="grid gap-3 rounded-xl bg-[#141c2b] p-4 text-white tabular-nums">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<strong>{!board.usbConnected ? 'Power off' : board.running ? 'Program running' : 'Program paused'}</strong>
				<span class="inline-flex items-center gap-2"><span class="size-4 rounded-full" style:background={color ?? '#475569'}></span>
					{cycle ? ledColor(cycle).name : color ? 'Held' : 'Off'} · LED</span>
			</div>
			<div class="border-t border-white/15 pt-3">
				<MeasurementGrid {sample} powered={board.usbConnected} wide={!compact} />
			</div>
			{#if topic === 'usb_hstx'}
				<p>Computer · {data && sample ? 'Received ' + sample.lux + ' lux' : 'No messages'}</p>
			{/if}
		</div>
		<div class="flex flex-wrap gap-2">
			{#if topic === 'rp2350'}
				<Button variant="outline" onclick={() => { board.toggleRunPause(); board.sampleEnvironment(); }}>{board.running ? 'Pause program' : 'Resume program'}</Button>
			{:else if topic === 'usb_hstx'}
				<Button variant="outline" disabled={!board.usbConnected} onclick={() => data = !data}>{data ? 'Use power-only cable' : 'Use data cable'}</Button>
				<Button variant="outline" onclick={() => board.toggleUsbPower()}>{board.usbConnected ? 'Unplug USB' : 'Reconnect USB'}</Button>
			{:else}
				{#if topic !== 'bme280'}
					<Button variant="outline" onclick={() => changeCable(board, 'first')}>{board.cable1Connected ? 'Unplug' : 'Reconnect'} first cable</Button>
				{/if}
				{#if topic !== 'bh1750'}
					<Button variant="outline" onclick={() => changeCable(board, 'second')}>{board.cable2Connected ? 'Unplug' : 'Reconnect'} last cable</Button>
				{/if}
				{#if topic === 'i2c'}
					<Button variant="outline" onclick={() => changeCable(board, 'address')}>{board.bh1750AddrHigh ? 'Restore' : 'Change'} light address</Button>
				{/if}
			{/if}
		</div>
		{#each channels as [key, name, min, max, unit]}
			{#if topic === 'bme280' ? key !== 'lux' : (topic === 'rp2350' || topic === 'bh1750') && key === 'lux'}
				<label class="block font-medium">{name} · {board.env[key]} {unit}
					<input type="range" class="block h-10 w-full accent-orange-500" {min} {max} value={board.env[key]}
						oninput={event => { board.env[key] = event.currentTarget.valueAsNumber; board.sampleEnvironment(); }} />
				</label>
			{/if}
		{/each}
		<p class="border-l-2 border-orange-500 pl-3" role="status">{reason}</p>
		{#if cycle}<HowItWorks engine={board} topic={topic === 'i2c' ? 'bus' : 'system'} label="Follow the signal" />{/if}
	{/if}
</section>
