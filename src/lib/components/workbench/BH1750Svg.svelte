<script lang="ts">
	import { useEngine } from '$lib/sim/context';
	const engine = useEngine();
	import type { HardwareDocTopicId } from '$lib/data/hardwareDocs';
	import type { WorkbenchHoverId } from '$lib/components/HardwareHoverCard.svelte';
	import { activateOnKey } from './cableGeometry';

	interface Props {
		luxIntensity: number;
		openDoc: (topic: HardwareDocTopicId) => void;
		hoverHandlers: (id: WorkbenchHoverId) => Record<string, unknown>;
	}

	let { luxIntensity, openDoc, hoverHandlers }: Props = $props();
</script>

<g transform="translate(466, 66)">
	<rect x="4" y="7" width="144" height="148" rx="12" fill="rgba(0,0,0,0.28)" />
	<rect
		x="0"
		y="0"
		width="144"
		height="148"
		rx="12"
		fill="url(#pcb-dark)"
		stroke={engine.bh1750Powered ? '#38bdf8' : '#334155'}
		stroke-opacity={engine.bh1750Powered ? '0.75' : '0.45'}
		stroke-width="2"
	/>

	{#each [[12, 12], [132, 12], [12, 136], [132, 136]] as [cx, cy]}
		<circle cx={cx} cy={cy} r="5.5" fill="#d4a338" />
		<circle cx={cx} cy={cy} r="2.8" fill="var(--bench-mat)" />
	{/each}

	<rect x="-4" y="44" width="22" height="34" rx="2.5" fill="#f1f5f9" stroke="#64748b" />
	<rect x="126" y="44" width="22" height="34" rx="2.5" fill="#f1f5f9" stroke="#64748b" />

	<circle cx="28" cy="24" r="3.8" fill={engine.bh1750Powered ? '#22c55e' : '#1e293b'} />
	<text x="38" y="27" class="tiny-silk">ON</text>

	<g
		class="doc-hotspot"
		transform="translate(72, 62)"
		role="button"
		tabindex="0"
		aria-label="Open BH1750 Light Sensor documentation"
		onclick={() => openDoc('bh1750')}
		onkeydown={(e) => activateOnKey(e, () => openDoc('bh1750'))}
		{...hoverHandlers('bh1750')}
	>
		{#if engine.bh1750Powered}
			<circle
				cx="0"
				cy="0"
				class="sensor-glow"
				r={16 + luxIntensity * 18}
				fill={`rgba(250, 204, 21, ${0.14 + luxIntensity * 0.42})`}
				filter="url(#glow-lux)"
			/>
		{/if}
		<rect
			x="-18"
			y="-15"
			width="36"
			height="30"
			rx="4"
			fill="#cbd5e1"
			stroke="#64748b"
			stroke-width="1.4"
		/>
		<rect
			x="-12"
			y="-9"
			width="24"
			height="18"
			rx="2.5"
			class="sensor-glow"
			fill={engine.bh1750Powered
				? `rgb(${Math.round(50 + luxIntensity * 205)}, ${Math.round(55 + luxIntensity * 175)}, ${Math.round(45 + luxIntensity * 70)})`
				: '#1e293b'}
		/>
		<text x="0" y="28" text-anchor="middle" class="chip-title">BH1750</text>
	</g>
	<g transform="translate(72, 62)" class="pointer-events-none" aria-hidden="true">
		<g transform="translate(18, -15)">
			<circle cx="0" cy="0" r="5.5" fill="#facc15" />
			<text
				x="0"
				y="2.7"
				text-anchor="middle"
				fill="#09090b"
				font-size="7.5"
				font-weight="800"
				font-family="var(--font-sans)"
			>
				i
			</text>
		</g>
		<text x="0" y="40" text-anchor="middle" class="sensor-readout lux">
			{engine.bh1750Powered
				? `${(engine.latest?.lux ?? engine.env.lux).toFixed(0)} lx`
				: 'NO PWR'}
		</text>
	</g>

	<!-- Clickable ADDR Jumper -->
	<g
		class="clickable-btn"
		transform="translate(72, 126)"
		role="button"
		tabindex="0"
		aria-label="I2C 0x{engine.bh1750Address.toString(16).toUpperCase()} — Toggle BH1750 I2C Address jumper"
		onclick={() => engine.toggleBH1750Address()}
		onkeydown={(e) => activateOnKey(e, () => engine.toggleBH1750Address())}
		{...hoverHandlers('bh1750_addr')}
	>
		<rect
			x="-42"
			y="-10"
			width="84"
			height="20"
			rx="5"
			fill={engine.bh1750AddrHigh ? '#422006' : '#0f172a'}
			stroke={engine.bh1750AddrHigh ? '#f59e0b' : '#475569'}
		/>
		<text x="0" y="4" text-anchor="middle" class="addr-text">
			I2C 0x{engine.bh1750Address.toString(16).toUpperCase()}
		</text>
	</g>
</g>
