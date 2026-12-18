<script lang="ts">
	import type { WorkbenchHoverId } from '$lib/components/HardwareHoverCard.svelte';
	import { activateOnKey, type CableBurst } from './cableGeometry';
	import type { UsbCableGeom } from './workbenchState.svelte';

	interface Props {
		connected: boolean;
		geom: UsbCableGeom;
		burst: CableBurst | null;
		highlighted?: boolean;
		onToggle: () => void;
		hoverHandlers: (id: WorkbenchHoverId) => Record<string, unknown>;
	}

	let {
		connected,
		geom,
		burst,
		highlighted = false,
		onToggle,
		hoverHandlers,
	}: Props = $props();
</script>

<g>
<g
	class="clickable-cable"
	role="button"
	tabindex="0"
	aria-label={connected
		? 'Unplug virtual USB-C power cable from Feather RP2350'
		: 'Plug virtual USB-C power cable into Feather RP2350'}
	onclick={onToggle}
	onkeydown={(e) => activateOnKey(e, onToggle)}
	{...hoverHandlers('usb_cable')}
>
	<!-- Generous invisible click target -->
	<rect x="-92" y="102" width="114" height="136" fill="transparent" />

	<!-- Vacant USB-C port highlight when unplugged -->
	{#if !connected}
		<rect
			x="10"
			y="120"
			width="16"
			height="50"
			rx="4"
			fill={highlighted ? 'rgba(245, 158, 11, 0.2)' : 'rgba(244, 63, 94, 0.14)'}
			stroke={highlighted ? '#f59e0b' : '#f43f5e'}
			stroke-width={highlighted ? '1.8' : '1.3'}
			stroke-dasharray="3.5 2.5"
			class="vacant-socket-ring"
		/>
		<path
			d="M {(geom.plugX + 22).toFixed(1)} {geom.plugY.toFixed(1)} Q -2 170 11 145"
			fill="none"
			stroke={highlighted ? '#f59e0b' : '#f43f5e'}
			stroke-opacity="0.55"
			stroke-width="1.3"
			stroke-dasharray="3 3"
		/>
	{/if}

	<!-- Drop shadow under dangling USB-C plug -->
	{#if geom.unpluggedAmt > 0.04}
		<ellipse
			cx={geom.plugX}
			cy={geom.plugY + 26}
			rx={15 + geom.unpluggedAmt * 4}
			ry={4.2 + geom.unpluggedAmt * 1.4}
			fill="rgba(0,0,0,0.28)"
			opacity={geom.unpluggedAmt * 0.85}
		/>
	{/if}

	<!-- Braided USB-C Power Cord -->
	<path
		d={geom.cordPath}
		stroke="#0f172a"
		stroke-width="11"
		stroke-linecap="round"
		fill="none"
	/>
	<path
		d={geom.cordPath}
		stroke={connected ? '#334155' : '#1e293b'}
		stroke-width="8"
		stroke-linecap="round"
		fill="none"
		class="cable-wire"
	/>
	<!-- Subtle woven highlight stripe -->
	<path
		d={geom.cordPath}
		stroke={connected ? '#f59e0b' : '#475569'}
		stroke-opacity={connected ? '0.45' : '0.3'}
		stroke-width="2"
		stroke-dasharray="4 5"
		stroke-linecap="round"
		fill="none"
	/>

	<!-- Moving USB-C Plug Housing -->
	<g
		transform="translate({geom.plugX.toFixed(1)}, {geom.plugY.toFixed(1)}) rotate({geom.rotDeg.toFixed(1)})"
	>
		<!-- Metallic USB-C plug tip (visible as it slides out) -->
		<g opacity={Math.max(0.35, geom.tipOpacity).toFixed(2)}>
			<rect
				x="14"
				y="-11"
				width="14"
				height="22"
				rx="2.5"
				fill="url(#metal-can)"
				stroke="#64748b"
				stroke-width="1.1"
			/>
			<line x1="18" y1="-6" x2="25" y2="-6" stroke="#475569" stroke-width="1" />
			<line x1="18" y1="6" x2="25" y2="6" stroke="#475569" stroke-width="1" />
		</g>

		<!-- Strain relief boot -->
		<rect
			x="-28"
			y="-9"
			width="10"
			height="18"
			rx="3"
			fill="#1e293b"
			stroke="#475569"
			stroke-width="1.1"
		/>
		<line x1="-24" y1="-6" x2="-24" y2="6" stroke="#475569" stroke-width="1" />
		<line x1="-21" y1="-6" x2="-21" y2="6" stroke="#475569" stroke-width="1" />

		<!-- Molded USB-C Plug Body -->
		<rect
			x="-19"
			y="-16"
			width="34"
			height="32"
			rx="5"
			fill="#1e293b"
			stroke={connected ? '#10b981' : highlighted ? '#f59e0b' : '#f43f5e'}
			stroke-width={highlighted && !connected ? '1.8' : '1.4'}
		/>

		<!-- Grip ridges -->
		<line x1="-11" y1="-10" x2="-11" y2="10" stroke="#475569" stroke-width="1.2" stroke-linecap="round" />
		<line x1="-7" y1="-10" x2="-7" y2="10" stroke="#475569" stroke-width="1.2" stroke-linecap="round" />

		<!-- 5V Power Status LED on Plug -->
		<circle
			cx="4"
			cy="0"
			r="3.8"
			fill={connected ? '#10d694' : '#334155'}
			filter={connected ? 'url(#glow-neo)' : undefined}
		/>
		{#if connected}
			<circle cx="4" cy="0" r="1.5" fill="#ecfdf5" />
		{/if}
	</g>

	<!-- Snap-in / Unplug Spark Feedback Burst -->
	{#if burst}
		{#key burst.key}
			<g transform="translate(14, 145)" class="pointer-events-none">
				{#if burst.kind === 'unplug'}
					<circle cx="0" cy="0" r="9" fill="none" stroke="#fb7185" stroke-width="2" class="burst-ring" />
					<line x1="-4" y1="-11" x2="-12" y2="-21" stroke="#facc15" stroke-width="1.8" stroke-linecap="round" class="burst-spark" />
					<line x1="-7" y1="0" x2="-19" y2="-4" stroke="#fb7185" stroke-width="1.8" stroke-linecap="round" class="burst-spark" />
					<line x1="-4" y1="11" x2="-12" y2="21" stroke="#facc15" stroke-width="1.8" stroke-linecap="round" class="burst-spark" />
				{:else}
					<circle cx="0" cy="0" r="10" fill="none" stroke="#10d694" stroke-width="2.4" class="burst-snap" />
					<circle cx="0" cy="0" r="6" fill="#f59e0b" opacity="0.4" class="burst-snap" />
				{/if}
			</g>
		{/key}
	{/if}
</g>
	<text
		x="-40"
		y={geom.labelY.toFixed(1)}
		text-anchor="middle"
		class="cable-tag pointer-events-none {connected ? '' : 'err'}"
	>
		{connected ? 'USB-C 5V' : 'POWER OFF'}
	</text>
	<text x="-40" y={(geom.labelY + 13).toFixed(1)} text-anchor="middle" class="cable-sub pointer-events-none">
		{connected ? 'Click to unplug' : 'Click to plug in'}
	</text>
</g>
