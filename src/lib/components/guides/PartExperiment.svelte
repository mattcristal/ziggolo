<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import type { PartId } from '$lib/data/rp2350';
	import { initialLab } from '$lib/learning/labs';
	import { practiceBoard } from '$lib/learning/hardware';
	import { advance, byteView, predictions, type Counter } from '$lib/learning/memory';
	import { provideEngine } from '$lib/sim/context';
	import ChipLab from '../learning/ChipLab.svelte';
	import { Button } from '../ui/button';
	import HardwareExperiment from './HardwareExperiment.svelte';
	import PinExperiment from './PinExperiment.svelte';

	let { id }: { id: PartId } = $props();
	const board = untrack(() => id === 'timers' ? provideEngine(practiceBoard()) : undefined);
	onDestroy(() => board?.destroy());
	let outcome = $state(initialLab());
	let counter = $state<Counter>({ phase: 'running', count: 0 });
	let phase = $state(0);
	let volts = $state(1.65);
	let frequency = $state(150);
	let byte = $state(65);
	let bits = $derived(byteView(byte).binary);
	let link = $state(true);
</script>

<div class="space-y-3 pb-2 pt-3">
	{#if id === 'core0' || id === 'i2c' || id === 'usb'}
		<HardwareExperiment compact topic={id === 'core0' ? 'rp2350' : id === 'usb' ? 'usb_hstx' : 'i2c'} />
	{:else if id === 'gpio' || id === 'pwm'}
		<PinExperiment />
	{:else if id === 'sram' || id === 'flash'}
		<p>Save a count in working memory. What survives when you unplug the board?</p>
		<div class="grid grid-cols-2 gap-3 rounded-xl bg-[#141c2b] p-3 text-white" role="status">
			<span>Flash<br />Counter program</span>
			<span>SRAM<br />{counter.count ?? 'Power off'}</span>
		</div>
		<div class="flex flex-wrap gap-2">
			<Button variant="outline" disabled={counter.phase === 'off'} onclick={() => counter = advance(counter, 'tick')}>Add one</Button>
			<Button variant="outline" disabled={counter.phase === 'off' && !counter.prediction} onclick={() => {
				counter = advance(counter, counter.phase === 'off' ? 'connect' : 'cut');
			}}>{counter.phase === 'off' ? 'Reconnect power' : 'Cut power'}</Button>
		</div>
		{#if counter.phase === 'off'}
			<label class="block">What will the board remember?
				<select class="block w-full rounded-md border bg-background p-2" bind:value={counter.prediction}>
					<option value={undefined}>Choose a prediction</option>
					{#each predictions as choice}<option>{choice}</option>{/each}
				</select>
			</label>
		{:else if counter.phase === 'restarted'}
			<p role="status">{counter.prediction === predictions[0] ? 'You got it!' : 'Only the program survived.'} The saved program restarted at zero. The previous count of {counter.before} was lost when power went away.</p>
		{/if}
	{:else if id === 'timers' || id === 'core1' || id === 'dma'}
		<p>{id === 'timers' ? 'Change the delay and compare the measured time between readings.' : id === 'dma' ?
			'Move colors from memory to a light strip. Watch when the processor can check a button.' :
			'Let one core read sensors while the other draws frames. Pause the first core and compare the counts.'}</p>
		<ChipLab lab={id === 'timers' ? 'interval' : id === 'dma' ? 'helpers' : 'cores'} bind:outcome />
		{#if id !== 'timers'}<Button variant="outline" onclick={() => outcome = initialLab()}>Start over</Button>{/if}
	{:else if id === 'bus'}
		<p>Move a reading from the sensor controller through the chip. Which part can use the number next?</p>
		<ol class="flex flex-wrap gap-2" aria-label="Path through the chip">
			{#each ['I²C', 'Core 0', 'SRAM'] as label, i}
				<li class="rounded-md bg-muted p-2 aria-current:bg-amber-400 aria-current:text-slate-950" aria-current={phase === i ? 'step' : undefined}>
					{label} · {phase >= i ? '40 lux' : '—'}
				</li>
			{/each}
		</ol>
		<Button variant="outline" onclick={() => phase = (phase + 1) % 3}>{['Read into Core 0', 'Store in SRAM', 'Start over'][phase]}</Button>
		<p role="status">{['The sensor controller has received the reading.', 'The core reads the number over the internal bus.', 'The core writes a copy into working memory over the bus.'][phase]}</p>
	{:else if id === 'adc'}
		<label class="block">Input voltage · {volts.toFixed(2)} V
			<input class="block h-10 w-full accent-orange-500" type="range" min="0" max="3.3" step="0.01" bind:value={volts} />
		</label>
		<p>The converter divides the range into 4,096 steps. With a 3.3 V reference this gives code <strong>{Math.min(4095, Math.floor(volts * 4096 / 3.3))}</strong>.</p>
	{:else if id === 'clocks'}
		<label class="block">Example clock · {frequency} MHz
			<input class="block h-10 w-full accent-orange-500" type="range" min="10" max="150" step="10" bind:value={frequency} />
		</label>
		<p>In one microsecond this clock ticks {frequency} times. An instruction can take several ticks.</p>
	{:else}
		<label class="block">Value to send · {byte}
			<input class="block h-10 w-full accent-orange-500" type="range" min="0" max="255" bind:value={byte} />
		</label>
		{#if id === 'pio'}
			<p>Each bit gets a pulse. A longer high part represents 1 in this example. Change the number and compare the pulses.</p>
			<div class="flex gap-1 rounded-xl bg-[#141c2b] p-3 text-center font-mono text-white">
				{#each bits as bit}
					<div class="grow">
						<svg viewBox="0 0 32 22" aria-hidden="true"><path d={'M1 20V2H' + (bit === '1' ? 22 : 10) + 'V20H32'} fill="none" stroke="#ffb454" stroke-width="2" /></svg>
						{bit}
					</div>
				{/each}
			</div>
		{:else}
			<p class="rounded-lg bg-[#141c2b] p-3 font-mono text-white">{bits} → {link ? byte : 'No valid byte'}</p>
			<Button variant="outline" onclick={() => link = !link}>{id === 'spi' ? link ? 'Stop clock' : 'Start clock' : link ? 'Mismatch speeds' : 'Match speeds'}</Button>
			<p role="status">{id === 'spi' ? link ? 'Each clock pulse tells the receiver when to read the next bit.' : 'With no clock pulses, the receiver cannot collect the bits.' :
				link ? 'Both ends use the same speed to find the bits.' : 'With very different speeds the receiver can sample the wrong bits.'}</p>
		{/if}
	{/if}
</div>
