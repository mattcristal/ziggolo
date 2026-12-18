<script lang="ts">
	import { useEngine } from '$lib/sim/context';
	const engine = useEngine();
	import type { HardwareDocTopicId } from '$lib/data/hardwareDocs';
	import { BOTTOM_HEADER_PINS, TOP_HEADER_PINS, FEATHER_PIN_MAP, type FeatherPinSpec } from '$lib/data/featherPinout';
	import type { WorkbenchHoverId } from '$lib/components/HardwareHoverCard.svelte';
	import { activateOnKey } from './cableGeometry';

	interface Props {
		neoHex: string;
		bootselDepth: number;
		resetDepth: number;
		bootselRipple: { key: number; pressed: boolean } | null;
		resetBurst: { key: number; bootloader: boolean } | null;
		runBurst: { key: number; running: boolean } | null;
		openDoc: (topic: HardwareDocTopicId, pin?: FeatherPinSpec) => void;
		hoverHandlers: (id: WorkbenchHoverId) => Record<string, unknown>;
	}

	let {
		neoHex,
		bootselDepth,
		resetDepth,
		bootselRipple,
		resetBurst,
		runBurst,
		openDoc,
		hoverHandlers,
	}: Props = $props();
</script>

<g transform="translate(26, 48)">
	<!-- PCB Shadow -->
	<rect x="4" y="8" width="346" height="196" rx="14" fill="rgba(0,0,0,0.28)" />
	<!-- PCB Body -->
	<rect
		x="0"
		y="0"
		width="346"
		height="196"
		rx="14"
		fill="url(#pcb-dark)"
		stroke={!engine.usbConnected ? '#1e293b' : engine.running ? '#384664' : '#263046'}
		stroke-width="2"
		class="pcb-body-border"
	/>
	{#if runBurst?.running}
		{#key runBurst.key}
			<rect
				x="0"
				y="0"
				width="346"
				height="196"
				rx="14"
				fill="none"
				stroke="#10d694"
				stroke-width="2.5"
				class="pcb-wake-shimmer pointer-events-none"
			/>
		{/key}
	{/if}

	<!-- Corner Mounting Holes -->
	{#each [[14, 14], [332, 14], [14, 182], [332, 182]] as [cx, cy]}
		<circle cx={cx} cy={cy} r="6.5" fill="#d4a338" />
		<circle cx={cx} cy={cy} r="3.6" fill="var(--bench-mat)" />
	{/each}

	<!-- Top Header Pins -->
	{#each TOP_HEADER_PINS as pin, i (pin.id)}
		{@const px = 48 + i * 22}
		<g
			class="pin-hotspot doc-hotspot"
			role="button"
			tabindex="0"
			aria-label="{pin.title} — inspect pin details"
			onclick={() => openDoc(pin.docTopic, pin)}
			onkeydown={(e) => activateOnKey(e, () => openDoc(pin.docTopic, pin))}
			{...hoverHandlers(pin.id)}
		>
			<rect x={px - 10} y="4" width="20" height="31" rx="4" class="pin-hit" />
			<circle cx={px} cy="14" r="5.2" fill={pin.padColor ?? '#d4a338'} />
			<circle cx={px} cy="14" r="2.4" fill="#0b101b" />
			<text x={px} y="30" text-anchor="middle" class="pin-text">{pin.label}</text>
		</g>
	{/each}

	<!-- Bottom Header Pins -->
	{#each BOTTOM_HEADER_PINS as pin, i (pin.id)}
		{@const px = 32 + i * 19}
		<g
			class="pin-hotspot doc-hotspot"
			role="button"
			tabindex="0"
			aria-label="{pin.title} — inspect pin details"
			onclick={() => openDoc(pin.docTopic, pin)}
			onkeydown={(e) => activateOnKey(e, () => openDoc(pin.docTopic, pin))}
			{...hoverHandlers(pin.id)}
		>
			<rect x={px - 9} y="160" width="18" height="31" rx="4" class="pin-hit" />
			<circle cx={px} cy="182" r="4.8" fill={pin.padColor ?? '#d4a338'} />
			<circle cx={px} cy="182" r="2.2" fill="#0b101b" />
			<text x={px} y="170" text-anchor="middle" class="pin-text">{pin.label}</text>
		</g>
	{/each}

	<!-- USB-C Port -->
	<g
		class="doc-hotspot"
		role="button"
		tabindex="0"
		aria-label={engine.usbConnected
			? 'Open USB-C and Web Serial documentation'
			: 'Plug in USB-C power to turn on Feather RP2350'}
		onclick={() => (engine.usbConnected ? openDoc('usb_hstx') : engine.powerOn())}
		onkeydown={(e) =>
			activateOnKey(e, () => (engine.usbConnected ? openDoc('usb_hstx') : engine.powerOn()))}
		{...hoverHandlers('usb_c')}
	>
		<rect
			x="-12"
			y="68"
			width="38"
			height="58"
			rx="6"
			fill="url(#metal-can)"
			stroke="#475569"
			stroke-width="1.5"
		/>
		<rect x="-6" y="76" width="20" height="42" rx="3" fill="#334155" />
		<text x="14" y="138" class="tiny-silk">USB-C</text>
	</g>

	<!-- JST-PH Battery Port -->
	<g
		class="pin-hotspot doc-hotspot"
		role="button"
		tabindex="0"
		aria-label="JST-PH 2-Pin LiPo Battery Port — open power and battery documentation"
		onclick={() => openDoc('usb_hstx', FEATHER_PIN_MAP.jst_bat)}
		onkeydown={(e) => activateOnKey(e, () => openDoc('usb_hstx', FEATHER_PIN_MAP.jst_bat))}
		{...hoverHandlers('jst_bat')}
	>
		<rect x="3" y="31" width="33" height="30" rx="4" class="pin-hit" />
		<rect x="6" y="34" width="30" height="24" rx="3" fill="#e2e8f0" stroke="#64748b" />
		<rect x="11" y="39" width="20" height="14" rx="1.5" fill="#1e293b" />
	</g>

	<!-- CHG Amber LED -->
	<g
		class="pin-hotspot doc-hotspot"
		role="button"
		tabindex="0"
		aria-label="CHG LiPo Battery Charger LED — open power and battery documentation"
		onclick={() => openDoc('usb_hstx', FEATHER_PIN_MAP.chg_led)}
		onkeydown={(e) => activateOnKey(e, () => openDoc('usb_hstx', FEATHER_PIN_MAP.chg_led))}
		{...hoverHandlers('chg_led')}
	>
		<rect x="36" y="38" width="18" height="24" rx="4" class="pin-hit" />
		<circle cx="44" cy="46" r="3.5" fill={engine.usbConnected ? '#f59e0b' : '#475569'} />
		<text x="44" y="58" text-anchor="middle" class="tiny-silk">CHG</text>
	</g>

	<!-- Red User LED (GPIO 7 / D13) -->
	<g
		class="doc-hotspot"
		transform="translate(56, 78)"
		role="button"
		tabindex="0"
		aria-label="LED GP7 — open Red LED and NeoPixel GPIO documentation"
		onclick={() => openDoc('gpio')}
		onkeydown={(e) => activateOnKey(e, () => openDoc('gpio'))}
		{...hoverHandlers('led_gp7')}
	>
		<rect x="-8" y="-6" width="16" height="12" rx="2" fill="#273247" stroke="#475569" />
		<rect
			x="-5"
			y="-4"
			width="10"
			height="8"
			rx="1.5"
			fill={engine.usbConnected && engine.redLedOn ? '#ff3b5c' : '#3a1824'}
			filter={engine.usbConnected && engine.redLedOn ? 'url(#glow-red)' : undefined}
		/>
		<text x="0" y="18" text-anchor="middle" class="tiny-silk">LED GP7</text>
	</g>

	<!-- RGB NeoPixel (GPIO 21) -->
	<g
		class="doc-hotspot"
		transform="translate(96, 78)"
		role="button"
		tabindex="0"
		aria-label="NEO GP21 — open RGB NeoPixel documentation"
		onclick={() => openDoc('gpio')}
		onkeydown={(e) => activateOnKey(e, () => openDoc('gpio'))}
		{...hoverHandlers('neopixel')}
	>
		<rect x="-11" y="-11" width="22" height="22" rx="3" fill="#e2e8f0" stroke="#64748b" />
		<circle
			cx="0"
			cy="0"
			r="7.5"
			class="board-light"
			fill={engine.usbConnected ? neoHex : '#1e293b'}
			filter={engine.usbConnected ? 'url(#glow-neo)' : undefined}
		/>
		{#if engine.usbConnected}
			<circle cx="0" cy="0" r="3" fill="rgba(255,255,255,0.65)" />
		{/if}
		<text x="0" y="23" text-anchor="middle" class="tiny-silk">NEO GP21</text>
	</g>

	<!-- RP2350 Silicon Chip (QFN-60) -->
	<g
		class="doc-hotspot chip-hotspot"
		transform="translate(178, 96)"
		role="button"
		tabindex="0"
		aria-label="Open RP2350 Processor documentation"
		onclick={() => openDoc('rp2350')}
		onkeydown={(e) => activateOnKey(e, () => openDoc('rp2350'))}
		{...hoverHandlers('rp2350')}
	>
		{#each Array(10) as _, k}
			<rect x={-32 + k * 7} y="-38" width="3" height="6" fill="#94a3b8" />
			<rect x={-32 + k * 7} y="32" width="3" height="6" fill="#94a3b8" />
			<rect x="-38" y={-32 + k * 7} width="6" height="3" fill="#94a3b8" />
			<rect x="32" y={-32 + k * 7} width="6" height="3" fill="#94a3b8" />
		{/each}
		{#if engine.usbConnected && engine.running && !engine.bootloaderMode}
			<rect
				x="-37"
				y="-37"
				width="74"
				height="74"
				rx="6"
				fill="none"
				stroke="#f7a41d"
				stroke-width="1.4"
				class="chip-run-breathe pointer-events-none"
			/>
		{/if}
		<rect
			class="chip-body"
			x="-34"
			y="-34"
			width="68"
			height="68"
			rx="4"
			fill="#1e2433"
			stroke={!engine.usbConnected
				? '#334155'
				: engine.bootloaderMode
					? '#38bdf8'
					: engine.running
						? '#f7a41d'
						: '#475569'}
			stroke-width="1.5"
		/>
		{#if runBurst}
			{#key runBurst.key}
				{#if runBurst.running}
					<rect
						x="-36"
						y="-36"
						width="72"
						height="72"
						rx="6"
						fill="rgba(16, 214, 148, 0.2)"
						stroke="#10d694"
						stroke-width="2.4"
						class="chip-resume-wave pointer-events-none"
					/>
					<rect
						x="-36"
						y="-36"
						width="72"
						height="72"
						rx="6"
						fill="none"
						stroke="#f7a41d"
						stroke-width="1.8"
						class="chip-resume-wave-delayed pointer-events-none"
					/>
				{:else}
					<rect
						x="-36"
						y="-36"
						width="72"
						height="72"
						rx="6"
						fill="rgba(148, 163, 184, 0.16)"
						stroke="#94a3b8"
						stroke-width="2.2"
						class="chip-pause-freeze pointer-events-none"
					/>
				{/if}
			{/key}
		{/if}
		{#if resetBurst}
			{#key resetBurst.key}
				<rect
					x="-36"
					y="-36"
					width="72"
					height="72"
					rx="6"
					fill={resetBurst.bootloader ? 'rgba(56, 189, 248, 0.22)' : 'rgba(247, 164, 29, 0.22)'}
					stroke={resetBurst.bootloader ? '#38bdf8' : '#fbbf24'}
					stroke-width="2.4"
					class="chip-reboot-pulse pointer-events-none"
				/>
			{/key}
		{/if}
		<circle cx="-24" cy="-24" r="2.2" fill="#94a3b8" />
		<text x="0" y="-6" text-anchor="middle" class="chip-title">RP2350</text>
	</g>
	<g transform="translate(178, 96)" class="pointer-events-none" aria-hidden="true">
		<g transform="translate(24, -24)">
			<circle cx="0" cy="0" r="6.5" fill="#f59e0b" />
			<text
				x="0"
				y="3"
				text-anchor="middle"
				fill="#09090b"
				font-size="8.5"
				font-weight="800"
				font-family="var(--font-sans)"
			>
				i
			</text>
		</g>
		<text x="0" y="8" text-anchor="middle" class="chip-sub">Cortex-M33</text>
		<text x="0" y="20" text-anchor="middle" class="chip-sub">
			{engine.usbConnected ? 'MicroZig' : 'NO POWER'}
		</text>
	</g>

	<!-- Interactive BOOTSEL Button -->
	<g
		class="clickable-btn"
		transform="translate(96, 134)"
		role="button"
		tabindex="0"
		aria-label="Toggle BOOTSEL button"
		onclick={() => engine.toggleBootsel()}
		onkeydown={(e) => activateOnKey(e, () => engine.toggleBootsel())}
		{...hoverHandlers('bootsel')}
	>
		{#if engine.bootselPressed}
			<rect
				x="-22"
				y="-17"
				width="44"
				height="34"
				rx="8"
				fill="none"
				stroke="#f7a41d"
				stroke-width="1.6"
				class="bootsel-hold-ring pointer-events-none"
			/>
		{/if}

		{#if bootselRipple}
			{#key bootselRipple.key}
				<circle
					cx="0"
					cy="0"
					r="9"
					fill="none"
					stroke={bootselRipple.pressed ? '#fbbf24' : '#94a3b8'}
					stroke-width="2"
					class="btn-ripple pointer-events-none"
				/>
			{/key}
		{/if}

		<rect
			x="-18"
			y="-13"
			width="36"
			height="26"
			rx="5"
			fill={engine.bootselPressed ? '#f7a41d' : '#334155'}
			stroke={engine.bootselPressed ? '#fde68a' : '#94a3b8'}
			stroke-width="1.5"
			class="switch-housing"
		/>
		<circle cx="0" cy="0" r="8.5" fill="rgba(15, 23, 42, 0.42)" />
		<circle
			cx="0"
			cy={(1.8 * (1 - bootselDepth)).toFixed(2)}
			r={(7.2 - 0.8 * bootselDepth).toFixed(2)}
			fill="rgba(0, 0, 0, 0.45)"
			opacity={(0.85 * Math.max(0, 1 - bootselDepth * 0.9)).toFixed(2)}
		/>
		<g
			transform="translate(0, {(bootselDepth * 1.1).toFixed(2)}) scale({(1 - bootselDepth * 0.16).toFixed(3)})"
		>
			<circle
				cx="0"
				cy="0"
				r="7"
				fill={engine.bootselPressed ? '#fffbeb' : '#cbd5e1'}
				stroke={engine.bootselPressed ? '#f59e0b' : '#64748b'}
				stroke-width="0.9"
			/>
			<path
				d="M -4 -2.5 A 4.8 4.8 0 0 1 4 -2.5"
				fill="none"
				stroke="#ffffff"
				stroke-width="1.2"
				stroke-linecap="round"
				opacity={(0.7 - bootselDepth * 0.35).toFixed(2)}
			/>
		</g>
		<text
			x="0"
			y="24"
			text-anchor="middle"
			class="btn-label {engine.bootselPressed ? 'bootsel-active' : ''}"
		>
			{engine.bootselPressed ? 'BOOT (HELD)' : 'BOOTSEL'}
		</text>
	</g>

	<!-- Interactive RESET Button -->
	<g
		class="clickable-btn"
		transform="translate(50, 134)"
		role="button"
		tabindex="0"
		aria-label="Press RESET button"
		onclick={() => engine.pressReset()}
		onkeydown={(e) => activateOnKey(e, () => engine.pressReset())}
		{...hoverHandlers('reset')}
	>
		{#if resetBurst}
			{#key resetBurst.key}
				<circle
					cx="0"
					cy="0"
					r="9"
					fill="none"
					stroke={resetBurst.bootloader ? '#38bdf8' : '#fb7185'}
					stroke-width="2.2"
					class="btn-ripple pointer-events-none"
				/>
				<circle
					cx="0"
					cy="0"
					r="6"
					fill={resetBurst.bootloader ? '#38bdf8' : '#fb7185'}
					opacity="0.35"
					class="btn-ripple pointer-events-none"
				/>
			{/key}
		{/if}

		<rect
			x="-16"
			y="-13"
			width="32"
			height="26"
			rx="5"
			fill={resetDepth > 0.25 ? '#475569' : '#334155'}
			stroke={resetDepth > 0.25 ? '#fda4af' : '#94a3b8'}
			stroke-width="1.5"
			class="switch-housing"
		/>
		<circle cx="0" cy="0" r="8" fill="rgba(15, 23, 42, 0.42)" />
		<circle
			cx="0"
			cy={(1.8 * (1 - resetDepth)).toFixed(2)}
			r={(6.8 - 0.8 * resetDepth).toFixed(2)}
			fill="rgba(0, 0, 0, 0.45)"
			opacity={(0.85 * Math.max(0, 1 - resetDepth * 0.9)).toFixed(2)}
		/>
		<g
			transform="translate(0, {(resetDepth * 1.2).toFixed(2)}) scale({(1 - resetDepth * 0.2).toFixed(3)})"
		>
			<circle
				cx="0"
				cy="0"
				r="6.5"
				fill={resetDepth > 0.25 ? '#fda4af' : '#fb7185'}
				stroke="#be123c"
				stroke-width="0.9"
			/>
			<path
				d="M -3.6 -2.2 A 4.4 4.4 0 0 1 3.6 -2.2"
				fill="none"
				stroke="#fff1f2"
				stroke-width="1.2"
				stroke-linecap="round"
				opacity={(0.75 - resetDepth * 0.4).toFixed(2)}
			/>
		</g>
		<text x="0" y="24" text-anchor="middle" class="btn-label">RESET</text>
	</g>

	<!-- 22-pin HSTX FPC Port -->
	<g
		class="doc-hotspot"
		transform="translate(242, 118)"
		role="button"
		tabindex="0"
		aria-label="Open HSTX 22-pin port documentation"
		onclick={() => openDoc('usb_hstx')}
		onkeydown={(e) => activateOnKey(e, () => openDoc('usb_hstx'))}
		{...hoverHandlers('hstx')}
	>
		<rect
			x="0"
			y="0"
			width="84"
			height="34"
			rx="4"
			fill="#1e293b"
			stroke="#64748b"
			stroke-width="1.5"
		/>
		<rect x="6" y="8" width="72" height="10" rx="2" fill="#e2e8f0" />
		{#each Array(12) as _, p}
			<rect x={10 + p * 5.5} y="19" width="2.5" height="9" fill="#d4a338" />
		{/each}
		<text x="42" y="-5" text-anchor="middle" class="tiny-silk">HSTX 22-PIN (GP12..19)</text>
	</g>

	<!-- STEMMA QT JST-SH Port -->
	<g
		class="doc-hotspot"
		transform="translate(314, 62)"
		role="button"
		tabindex="0"
		aria-label="STEMMA QT I2C1 — open STEMMA QT and I2C bus documentation"
		onclick={() => openDoc('i2c')}
		onkeydown={(e) => activateOnKey(e, () => openDoc('i2c'))}
		{...hoverHandlers('i2c')}
	>
		<rect
			x="0"
			y="0"
			width="32"
			height="36"
			rx="3"
			fill="#f1f5f9"
			stroke="#64748b"
			stroke-width="1.4"
		/>
		<rect x="12" y="5" width="18" height="26" rx="2" fill="#0f172a" />
		<text x="-8" text-anchor="end" class="tiny-silk">
			<tspan x="-8" y="14">STEMMA</tspan>{' '}<tspan x="-8" y="26">QT I2C1</tspan>
		</text>
	</g>
</g>
