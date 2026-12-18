<script lang="ts">
	import type { WorkbenchHoverId } from '$lib/components/HardwareHoverCard.svelte';
	import { activateOnKey, type CableBurst, type CableGeom } from './cableGeometry';

	interface Props {
		hoverId: WorkbenchHoverId;
		ariaLabel: string;
		tagConnected: string;
		connected: boolean;
		powerLive: boolean;
		busActive: boolean;
		geom: CableGeom;
		burst: CableBurst | null;
		hitX: number;
		hitWidth: number;
		leftCollarX: number;
		rightSocketX: number;
		vacantRectX: number;
		vacantArcCtrlX: number;
		vacantArcEndX: number;
		labelX: number;
		disconnectedPowerColor: string;
		onToggle: () => void;
		hoverHandlers: (id: WorkbenchHoverId) => Record<string, unknown>;
	}

	let {
		hoverId,
		ariaLabel,
		tagConnected,
		connected,
		powerLive,
		busActive,
		geom,
		burst,
		hitX,
		hitWidth,
		leftCollarX,
		rightSocketX,
		vacantRectX,
		vacantArcCtrlX,
		vacantArcEndX,
		labelX,
		disconnectedPowerColor,
		onToggle,
		hoverHandlers,
	}: Props = $props();
</script>

<g>
<g
	class="clickable-cable"
	role="button"
	tabindex="0"
	aria-label={ariaLabel}
	onclick={onToggle}
	onkeydown={(e) => activateOnKey(e, onToggle)}
	{...hoverHandlers(hoverId)}
>
	<rect x={hitX} y="96" width={hitWidth} height="132" fill="transparent" />

	<!-- Vacant socket highlight when unplugged -->
	{#if !connected}
		<rect
			x={vacantRectX}
			y="108"
			width="14"
			height="39"
			rx="3"
			fill="rgba(244, 63, 94, 0.14)"
			stroke="#f43f5e"
			stroke-width="1.3"
			stroke-dasharray="3 2.5"
			class="vacant-socket-ring"
		/>
		<path
			d="M {(geom.plugX + 12).toFixed(1)} {geom.plugY.toFixed(1)} Q {vacantArcCtrlX} 152 {vacantArcEndX} 128"
			fill="none"
			stroke="#f43f5e"
			stroke-opacity="0.45"
			stroke-width="1.2"
			stroke-dasharray="3 3"
		/>
	{/if}

	<!-- Soft bench drop shadow under dangling connector -->
	{#if geom.unpluggedAmt > 0.04}
		<ellipse
			cx={geom.plugX - 2}
			cy={geom.plugY + 20}
			rx={9.5 + geom.unpluggedAmt * 3.8}
			ry={3.5 + geom.unpluggedAmt * 1.2}
			fill="rgba(0,0,0,0.28)"
			opacity={geom.unpluggedAmt * 0.85}
		/>
	{/if}

	<!-- Seated left JST SH collar -->
	<rect
		x={leftCollarX}
		y="113"
		width="10"
		height="29"
		rx="2"
		fill="#e2e8f0"
		stroke="#64748b"
		stroke-width="1.1"
	/>

	<!-- 4 Spring-Animated Colored Wires (GND, 3.3V, SDA, SCL) -->
	<path
		d={geom.wires[0]}
		stroke="#334155"
		stroke-width="3.2"
		stroke-linecap="round"
		fill="none"
		class="cable-wire"
	/>
	<path
		d={geom.wires[1]}
		stroke={powerLive ? '#ef4444' : disconnectedPowerColor}
		stroke-width="3.2"
		stroke-linecap="round"
		fill="none"
		class="cable-wire"
	/>
	<path
		d={geom.wires[2]}
		stroke={busActive ? '#7dd3fc' : '#3b82f6'}
		stroke-width={busActive ? '4.2' : '3.2'}
		stroke-linecap="round"
		fill="none"
		class="cable-wire"
	/>
	<path
		d={geom.wires[3]}
		stroke={busActive ? '#fef08a' : '#eab308'}
		stroke-width={busActive ? '4.2' : '3.2'}
		stroke-linecap="round"
		fill="none"
		class="cable-wire"
	/>

	<!-- Moving Right JST SH 4-Pin Plug -->
	<g
		transform="translate({geom.plugX.toFixed(1)}, {geom.plugY.toFixed(1)}) rotate({geom.rotDeg.toFixed(1)})"
	>
		<g opacity={geom.pinOpacity.toFixed(2)}>
			<line x1="6" y1="-9" x2="11.5" y2="-9" stroke="#cbd5e1" stroke-width="1.8" stroke-linecap="round" />
			<line x1="6" y1="-3" x2="11.5" y2="-3" stroke="#e2e8f0" stroke-width="1.8" stroke-linecap="round" />
			<line x1="6" y1="3" x2="11.5" y2="3" stroke="#cbd5e1" stroke-width="1.8" stroke-linecap="round" />
			<line x1="6" y1="9" x2="11.5" y2="9" stroke="#e2e8f0" stroke-width="1.8" stroke-linecap="round" />
		</g>
		<rect
			x="-7"
			y="-14.5"
			width="14"
			height="29"
			rx="2.5"
			fill="#f8fafc"
			stroke={connected ? '#64748b' : '#f43f5e'}
			stroke-width="1.2"
		/>
		<line x1="-2.5" y1="-10" x2="-2.5" y2="10" stroke="#94a3b8" stroke-width="1" />
		<line x1="1" y1="-10" x2="1" y2="10" stroke="#94a3b8" stroke-width="1" />
	</g>

	<!-- Socket Spark / Snap-in Feedback Burst -->
	{#if burst}
		{#key burst.key}
			<g transform="translate({rightSocketX}, 127.5)" class="pointer-events-none">
				{#if burst.kind === 'unplug'}
					<circle cx="0" cy="0" r="8" fill="none" stroke="#fb7185" stroke-width="2" class="burst-ring" />
					<line x1="-2" y1="-10" x2="-8" y2="-20" stroke="#facc15" stroke-width="1.8" stroke-linecap="round" class="burst-spark" />
					<line x1="-6" y1="-3" x2="-17" y2="-8" stroke="#fb7185" stroke-width="1.8" stroke-linecap="round" class="burst-spark" />
					<line x1="-6" y1="4" x2="-17" y2="9" stroke="#facc15" stroke-width="1.8" stroke-linecap="round" class="burst-spark" />
					<line x1="-2" y1="10" x2="-8" y2="20" stroke="#fb7185" stroke-width="1.8" stroke-linecap="round" class="burst-spark" />
				{:else}
					<circle cx="0" cy="0" r="8" fill="none" stroke="#10d694" stroke-width="2.2" class="burst-snap" />
					<circle cx="0" cy="0" r="5" fill="#10d694" opacity="0.35" class="burst-snap" />
				{/if}
			</g>
		{/key}
	{/if}
</g>
	<text
		x={labelX}
		y={geom.labelY.toFixed(1)}
		text-anchor="middle"
		class="cable-tag pointer-events-none {connected ? '' : 'err'}"
	>
		{connected ? tagConnected : 'UNPLUGGED'}
	</text>
	<text x={labelX} y={(geom.labelY + 13).toFixed(1)} text-anchor="middle" class="cable-sub pointer-events-none">
		{connected ? 'Click to unplug' : 'Click to plug in'}
	</text>
</g>
