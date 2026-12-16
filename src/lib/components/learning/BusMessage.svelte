<script lang="ts">
	import type { NewI2CTransaction } from '$lib/sim/virtualBus';
	import { busBytes, messageMeaning, waveform } from '$lib/learning/i2c';
	import { address } from '$lib/learning/howItWorks';
	import { Button } from '../ui/button';

	let { tx }: { tx: NewI2CTransaction } = $props();
	let bytes = $derived(busBytes(tx));
	let index = $state(0);
	let selected = $state(0);
	let byte = $derived(bytes[index]);
	let last = $derived(index === bytes.length - 1);
	let wave = $derived(waveform(byte, last));
	let conflict = $state(false);
	function seek(n: number) {
		index = n;
		selected = 0;
	}
</script>

<section class="min-w-0 space-y-3 text-sm leading-relaxed">
	<h3 class="font-semibold">{tx.note} · {address(tx.address)}</h3>
	<p>{messageMeaning(tx)}</p>
	<div class="flex flex-wrap gap-1" role="group" aria-label="Message bytes">
		{#each bytes as item, i}
			<button class="min-h-10 rounded-lg bg-muted px-2 py-1 text-xs aria-pressed:bg-orange-400 aria-pressed:text-slate-950"
				aria-pressed={i === index} onclick={() => seek(i)}>{item.label} <strong class="font-mono">{address(item.value)}</strong></button>
		{/each}
	</div>
	<div class="rounded-xl bg-[#101c30] p-3 text-white">
		<p class="text-xs text-slate-300">{byte.start ? byte.start + ' · ' : ''}{byte.sender} sends {address(byte.value)} · {byte.response === 'End read' ? 'NACK to finish' : byte.response}{last ? ' · Stop' : ''}</p>
		<svg class="mx-auto block w-full" viewBox="-54 -3 490 142" aria-hidden="true">
			<rect x={32+selected*40} y="0" width="40" height="138" rx="4" fill="#ffffff1c" />
			<g font-size="17" font-weight="600">
				<text x="-51" y="35" fill="#fdba74">SCL</text>
				<text x="-51" y="95" fill="#7dd3fc">SDA</text>
				{#each wave.bits as bit, i}
					<text x={52+i*40} y="130" text-anchor="middle" fill={i === 8 ? '#fdba74' : 'white'}>{bit}</text>
				{/each}
			</g>
			<g fill="none" stroke-width="3" stroke-linejoin="round">
				<path d={wave.clock} stroke="#fdba74" />
				<path d={wave.data} stroke="#7dd3fc" />
			</g>
		</svg>
		<div class="grid grid-cols-9 gap-0.5 sm:ml-[17.55%] sm:mr-[8.98%]" role="group" aria-label="Inspect a clock pulse">
			{#each wave.bits as bit, i}
				<button class="min-h-10 rounded-md bg-white/10 font-mono aria-pressed:bg-orange-400 aria-pressed:text-slate-950"
					aria-label="Pulse {i+1}, bit {bit}" aria-pressed={selected === i} onclick={() => selected = i}>{bit}</button>
			{/each}
		</div>
		<p class="mt-2 text-sm" role="status">Pulse {selected+1} ·
			{#if selected === 8}
				{byte.response === 'End read' ? 'The board leaves data high to finish the read. This final NACK is normal.' :
					byte.response === 'ACK' ? 'The receiver pulls data low to acknowledge this byte (ACK).' : 'Data stays high. The device did not acknowledge the address (NACK).'}
			{:else if byte.start}
				{selected === 7 ? wave.bits[7] === '1' ? 'A 1 asks to read from the sensor.' : 'A 0 asks to write to the sensor.' :
					'The first seven bits select address ' + address(tx.address) + '. This bit is ' + wave.bits[selected] + '.'}
			{:else}
				{byte.sender} sends {wave.bits[selected]}. This bit contributes {Number(wave.bits[selected]) * 2 ** (7-selected)} to the byte’s value of {byte.value}.
			{/if}
		</p>
	</div>
	<div class="flex flex-wrap items-center justify-between gap-1">
		<Button size="sm" variant="outline" disabled={!index} onclick={() => seek(index-1)}>Previous byte</Button>
		<span class="text-xs">{index+1}/{bytes.length}</span>
		<Button size="sm" variant="outline" disabled={last} onclick={() => seek(index+1)}>Next byte</Button>
	</div>
	<p>The clock wire (SCL) sets the pace. Read the data wire (SDA) while the clock is high. Eight bits carry a byte. The ninth pulse lets the receiver answer.</p>
	<p class="text-xs text-muted-foreground">Illustrative timing. The simulator logs bytes and one result per message. {tx.ack ? 'The diagram models the individual acknowledgements.' : 'This example shows failure at the first address. The log cannot locate the exact failed pulse.'}</p>
	<details>
		<summary class="cursor-pointer py-2 font-semibold">Start, stop and shared addresses</summary>
		<p>A falling data line while the clock is high starts a message. A rising one stops it. A repeated start lets the board switch from selecting a register to reading its contents.</p>
		<p class="my-2">Imagine two light sensors on one cable. The board asks for 0x23. Which sensor answers?</p>
		<Button variant="outline" class="h-auto max-w-full whitespace-normal py-2" aria-pressed={conflict} onclick={() => conflict = !conflict}>Sensor B · {conflict ? '0x23' : '0x5C'} · Change address</Button>
		<p class="mt-2" role="status">Sensor A · 0x23. {conflict ? 'Both answer together. The board cannot tell their replies apart. Give one a different address.' : 'Only sensor A replies. Sensor B listens for 0x5C.'}</p>
	</details>
</section>
