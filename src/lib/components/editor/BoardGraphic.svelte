<script lang="ts">
	import Feather from '../workbench/FeatherRP2350Svg.svelte';
	import Light from '../workbench/BH1750Svg.svelte';
	import Weather from '../workbench/BME280Svg.svelte';
	import { useEngine } from '../../sim/context';
	import type { SymbolName } from '../../sim/firmwareParser';
	const engine = useEngine();
	let { color, runId = 0, led = false, sensors = false, selected }: {
		color: string; runId?: number; led?: boolean; sensors?: boolean; selected?: SymbolName;
	} = $props();
</script>

<div inert class="preview">
	<svg viewBox={sensors ? '10 32 380 354' : '14 38 372 224'} aria-hidden="true">
		<defs>
			<filter id="glow-lux"><feGaussianBlur stdDeviation="3" /></filter>
			<filter id="glow-neo" x="-80%" y="-80%" width="260%" height="260%">
				<feGaussianBlur stdDeviation="7" result="blur" />
				<feMerge>
					<feMergeNode in="blur" />
					<feMergeNode in="SourceGraphic" />
				</feMerge>
			</filter>
			<filter id="glow-red" x="-80%" y="-80%" width="260%" height="260%">
				<feGaussianBlur stdDeviation="4.5" result="blur" />
				<feMerge>
					<feMergeNode in="blur" />
					<feMergeNode in="SourceGraphic" />
				</feMerge>
			</filter>
			<linearGradient id="pcb-dark" x1="0%" y1="0%" x2="100%" y2="100%">
				<stop offset="0%" stop-color="#191e2b" />
				<stop offset="100%" stop-color="#0f131c" />
			</linearGradient>
			<linearGradient id="metal-can" x1="0%" y1="0%" x2="100%" y2="100%">
				<stop offset="0%" stop-color="#e2e8f0" />
				<stop offset="50%" stop-color="#94a3b8" />
				<stop offset="100%" stop-color="#cbd5e1" />
			</linearGradient>
		</defs>
		<Feather neoHex={color} bootselDepth={0} resetDepth={0} bootselRipple={null}
			resetBurst={null} runBurst={null} openDoc={() => {}} hoverHandlers={() => ({})} />
		{#if runId}
			{#key runId}
				<g fill="none" stroke="#fbbf24" stroke-width="4" class="run-trace">
					<rect x="162" y="102" width="84" height="84" rx="8" />
					{#if led}<circle cx="122" cy="126" r="20" />{/if}
				</g>
			{/key}
		{/if}
		{#if sensors}
			<g transform="translate(68 260) scale(.72) translate(-466 -66)">
				<Light luxIntensity={Math.min(1, engine.env.lux/1000)} openDoc={() => {}} hoverHandlers={() => ({})} />
				<Weather tempHue={200 - engine.env.tempC * 4} openDoc={() => {}} hoverHandlers={() => ({})} />
			</g>
			<g fill="none" stroke="#f59e0b" stroke-width="4">
				{#if selected === 'BH1750_ADDR'}
					<rect x="61" y="254" width="118" height="119" rx="12" />
				{:else if selected === 'BME280_ADDR'}
					<rect x="222" y="254" width="132" height="119" rx="12" />
				{:else if selected === 'POLL_INTERVAL_MS'}
					<rect x="162" y="102" width="84" height="84" rx="8" />
				{:else if selected}
					<circle cx="122" cy="126" r="20" />
				{/if}
				{#if engine.latestCycle?.result.decision.rule === 'scan'}
					{#key engine.lastI2CPulseAt}
						<path class="scan" d="M204 224V245H120V260 M204 245H282V260" />
					{/key}
				{/if}
			</g>
		{/if}
	</svg>
</div>

<style>
	.run-trace { opacity: 0; }
	@media (prefers-reduced-motion: no-preference) {
		.run-trace { opacity: 1; }
		.run-trace > * { animation: trace var(--motion-confirm) 140ms both; }
		.run-trace circle { animation-delay: 400ms; }
		.scan { stroke-dasharray: 9 5; animation: pulse 600ms linear; }
	}
	@keyframes pulse { from { stroke-dashoffset: 56; } }
	@keyframes trace { 0%, 100% { opacity: 0; } 35% { opacity: 1; } }
	.preview :global(text) { fill: #cbd5e1; font: 8px var(--font-mono); }
	.preview :global(.chip-title) { fill: white; font-size: 11px; }
	.preview :global(.pin-hit) { fill: transparent; }
</style>
