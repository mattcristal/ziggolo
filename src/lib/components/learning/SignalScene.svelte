<script lang="ts">
	import Sun from '@lucide/svelte/icons/sun';
	import Thermometer from '@lucide/svelte/icons/thermometer';
	import { untrack } from 'svelte';
	import { provideEngine } from '$lib/sim/context';
	import { ZiggoloEngine } from '$lib/sim/engine.svelte';
	import type { CycleRecording } from '$lib/sim/virtualBus';
	import { ledColor, type Stage, type Topic } from '$lib/learning/howItWorks';
	import Feather from '../workbench/FeatherRP2350Svg.svelte';
	import Light from '../workbench/BH1750Svg.svelte';
	import Weather from '../workbench/BME280Svg.svelte';

	let { cycle, stage, playing, topic }: { topic: Topic; cycle: CycleRecording; stage: Stage; playing: boolean } = $props();
	// The SVGs use engine context for jumper and power indicators. Never start a polling loop here.
	const display = provideEngine(new ZiggoloEngine(true));
	untrack(() => Object.assign(display, cycle.wiring, { redLedOn: cycle.result.redLedOn }));
	const inertProps = { openDoc: () => {}, hoverHandlers: () => ({}) };
	const paths = {
		light: 'M370 170 H420 Q448 170 448 142 V115 Q448 93 470 93 H512',
		weather: 'M370 170 H420 Q448 170 448 198 V280 Q448 302 470 302 H502'
	};
	let focus = $derived(stage.focus);
	let transfer = $derived(stage.transfer);
	let color = $derived(ledColor(cycle).hex);
	let intensity = $derived(Math.min(1, Math.log10(cycle.result.sampled.lux + 1) / 4.3));
	let hue = $derived(Math.max(0, Math.min(220, 215 - (cycle.result.sampled.tempC - 5) * 215 / 35)));
</script>

<div class="scene" inert aria-hidden="true">
	<svg viewBox="0 0 704 436" class="block w-full">
		<defs>
			<radialGradient id="room-light">
				<stop stop-color="#ffcd75" stop-opacity={0.06 + intensity * 0.39} />
				<stop offset="1" stop-color="#ffcd75" stop-opacity="0" />
			</radialGradient>
		</defs>
		{#if focus === 'room'}
			<ellipse cx="550" cy={topic === 'weather' ? 310 : 90} rx="340" ry="330" fill="url(#room-light)" />
		{/if}
		{#each ['light','weather'] as sensor}
			{@const light = sensor === 'light'}
			{@const connected = light ? display.bh1750Powered : display.bme280Powered}
			<path d={light ? paths.light : paths.weather} fill="none" stroke={connected ? '#71839e' : '#475569'}
				stroke-width="5" stroke-dasharray={connected ? undefined : '9 12'} />
		{/each}
		<g transform="translate(0 60)">
			<Feather {...inertProps} neoHex={color} bootselDepth={0} resetDepth={0} bootselRipple={null} resetBurst={null} runBurst={null} />
		</g>
		<g transform="translate(48 -34)">
			<Light {...inertProps} luxIntensity={intensity} />
		</g>
		<g transform="translate(-186 175)">
			<Weather {...inertProps} tempHue={hue} />
		</g>
		{#if stage.missing}
			<path d={paths[stage.missing]} stroke="#fda4af" stroke-width="5" stroke-dasharray="9 12" fill="none" />
			<path d={stage.missing === 'light' ? 'M437 110 l22 22 m0 -22 l-22 22' : 'M437 230 l22 22 m0 -22 l-22 22'}
				stroke="#fda4af" stroke-width="6" stroke-linecap="round" />
		{:else if transfer}
			{#key stage}
				<path d={paths[transfer.sensor]} stroke="#ffb454" stroke-width="5" fill="none" />
				<circle r="10" fill="white" stroke="#f97316" stroke-width="4" class="packet"
					style:offset-path={'path("' + paths[transfer.sensor] + '")'}
					style:animation-direction={transfer.direction === 'reply' ? 'reverse' : 'normal'}
					style:animation-play-state={playing ? 'running' : 'paused'} />
			{/key}
		{/if}
		{#key stage}
			<g class="focus" stroke="#ffb454" stroke-width="5" fill="none">
				{#if focus === 'board'}<rect x="18" y="100" width="362" height="212" rx="20" />{/if}
				{#if focus === 'processor'}<rect x="160" y="160" width="88" height="88" rx="11" />{/if}
				{#if focus === 'led'}<circle cx="122" cy="186" r="26" /><circle cx="122" cy="186" r="12" fill={color} stroke="white" stroke-width="2" />{/if}
				{#if focus === 'light' || focus === 'bus'}<rect x="506" y="24" width="160" height="164" rx="18" />{/if}
				{#if focus === 'weather' || focus === 'bus'}<rect x="496" y="233" width="180" height="164" rx="18" />{/if}
			</g>
		{/key}
		<g class="labels">
			<text x="199" y="352">{focus === 'processor' ? 'Processor' : focus === 'led' ? ledColor(cycle).name + ' LED' : 'Board'}</text>
			<text x="586" y="217">{display.bh1750Powered ? 'Light' : 'Light off'}</text>
			<text x="586" y="426">{display.bme280Powered ? 'Weather' : 'Weather off'}</text>
		</g>
	</svg>
	{#if focus === 'room'}
		<div class="absolute top-[6%] left-[5%] flex items-center gap-2 text-sm font-medium text-orange-200 sm:text-base">
			{#if topic === 'weather'}
				<Thermometer /> Room air
			{:else}
				<Sun /> {topic === 'system' ? 'Room conditions' : 'Room light'}
			{/if}
		</div>
	{:else if transfer}
		<div class="absolute top-3 left-4 text-sm font-medium text-orange-200">
			{transfer.direction === 'request' ? 'Board → sensor' : 'Sensor → board'}
		</div>
	{/if}
</div>

<style>
	.scene {
		position: relative;
		--bench-mat: #111c30;
		background: radial-gradient(#ffffff15 1px, transparent 1px) 0 0 / 16px 16px, var(--bench-mat);
		border-radius: 1rem;
		overflow: hidden;
	}
	.scene :global(text) { fill: #d3deef; font: 9px var(--font-mono); }
	.scene .labels text { font: 600 29px var(--font-sans); text-anchor: middle; fill: white; }
	.scene :global(.pin-hit), .scene :global(.sensor-readout), .scene :global(.tiny-silk),
	.scene :global(.chip-run-breathe) { display: none; }
	.scene :global([fill="url(#pcb-dark)"]) { fill: #202c42; }
	.scene :global([fill="url(#metal-can)"]) { fill: #b7c6db; }
	.scene :global([filter]) { filter: none; }
	.packet { offset-distance: 50%; }
	@media (prefers-reduced-motion: no-preference) {
		.packet { animation: travel var(--motion-signal) ease-in-out forwards; }
		.focus { animation: focus var(--motion-hardware) ease-out; }
	}
	@keyframes focus { from { opacity: .3; stroke-width: 9px; } }
	@keyframes travel { from { offset-distance: 0%; } to { offset-distance: 100%; } }
</style>
