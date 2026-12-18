<script lang="ts">
	import { useEngine } from '$lib/sim/context';
	const engine = useEngine();
	import type { HardwareDocTopicId } from '$lib/data/hardwareDocs';
	import type { WorkbenchHoverId } from '$lib/components/HardwareHoverCard.svelte';
	import { activateOnKey } from './cableGeometry';

	interface Props {
		tempHue: number;
		openDoc: (topic: HardwareDocTopicId) => void;
		hoverHandlers: (id: WorkbenchHoverId) => Record<string, unknown>;
	}

	let { tempHue, openDoc, hoverHandlers }: Props = $props();
</script>

<g transform="translate(690, 66)">
	<rect x="4" y="7" width="164" height="148" rx="12" fill="rgba(0,0,0,0.28)" />
	<rect
		x="0"
		y="0"
		width="164"
		height="148"
		rx="12"
		fill="url(#pcb-dark)"
		stroke={engine.bme280Powered ? '#10d694' : '#334155'}
		stroke-opacity={engine.bme280Powered ? '0.75' : '0.45'}
		stroke-width="2"
	/>

	{#each [[12, 12], [152, 12], [12, 136], [152, 136]] as [cx, cy]}
		<circle cx={cx} cy={cy} r="5.5" fill="#d4a338" />
		<circle cx={cx} cy={cy} r="2.8" fill="var(--bench-mat)" />
	{/each}

	<rect x="-4" y="44" width="22" height="34" rx="2.5" fill="#f1f5f9" stroke="#64748b" />
	<rect x="146" y="44" width="22" height="34" rx="2.5" fill="#f1f5f9" stroke="#64748b" />

	<circle cx="28" cy="24" r="3.8" fill={engine.bme280Powered ? '#22c55e' : '#1e293b'} />
	<text x="38" y="27" class="tiny-silk">ON · I2C/SPI</text>

	<g
		class="doc-hotspot"
		transform="translate(82, 58)"
		role="button"
		tabindex="0"
		aria-label="Open BME280 Environmental Sensor documentation"
		onclick={() => openDoc('bme280')}
		onkeydown={(e) => activateOnKey(e, () => openDoc('bme280'))}
		{...hoverHandlers('bme280')}
	>
		{#if engine.bme280Powered}
			<circle cx="0" cy="0" r="24" class="sensor-glow" fill={`hsla(${tempHue}, 85%, 58%, 0.18)`} />
		{/if}
		<rect
			x="-15"
			y="-15"
			width="30"
			height="30"
			rx="3"
			fill="url(#metal-can)"
			stroke="#475569"
			stroke-width="1.4"
		/>
		<circle cx="6" cy="-6" r="2.6" fill="#0f172a" />
		<text x="0" y="28" text-anchor="middle" class="chip-title">BME280</text>
	</g>
	<g transform="translate(82, 58)" class="pointer-events-none" aria-hidden="true">
		<g transform="translate(15, -15)">
			<circle cx="0" cy="0" r="5.5" fill="#10d694" />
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
		<text x="0" y="42" text-anchor="middle" class="sensor-readout env">
			{#if engine.bme280Powered}
				{(engine.latest?.temp_c ?? engine.env.tempC).toFixed(1)}°C ·
				{(engine.latest?.hum_pct ?? engine.env.humPct).toFixed(0)}%
			{:else}
				NO PWR
			{/if}
		</text>
		<text x="0" y="54" text-anchor="middle" class="tiny-silk">
			{engine.bme280Powered
				? `${(engine.latest?.press_hpa ?? engine.env.pressHpa).toFixed(1)} hPa`
				: 'Disconnected'}
		</text>
	</g>

	<!-- Clickable SDO Jumper -->
	<g
		class="clickable-btn"
		transform="translate(82, 128)"
		role="button"
		tabindex="0"
		aria-label="I2C 0x{engine.bme280Address.toString(16).toUpperCase()} — Toggle BME280 SDO I2C address jumper"
		onclick={() => engine.toggleBME280Address()}
		onkeydown={(e) => activateOnKey(e, () => engine.toggleBME280Address())}
		{...hoverHandlers('bme280_addr')}
	>
		<rect
			x="-44"
			y="-10"
			width="88"
			height="20"
			rx="5"
			fill={engine.bme280SdoHigh ? '#422006' : '#0f172a'}
			stroke={engine.bme280SdoHigh ? '#f59e0b' : '#475569'}
		/>
		<text x="0" y="4" text-anchor="middle" class="addr-text">
			I2C 0x{engine.bme280Address.toString(16).toUpperCase()}
		</text>
	</g>
</g>
