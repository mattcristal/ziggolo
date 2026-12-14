<script module lang="ts">
	import type { FeatherDetailHoverId } from '$lib/data/featherPinout';

	export type WorkbenchHoverId =
		| 'rp2350'
		| 'bh1750'
		| 'bme280'
		| 'i2c'
		| 'led_d7'
		| 'neopixel'
		| 'usb_c'
		| 'usb_cable'
		| 'hstx'
		| 'bootsel'
		| 'reset'
		| 'cable1'
		| 'cable2'
		| 'bh1750_addr'
		| 'bme280_addr'
		| FeatherDetailHoverId;

	export interface AnchorRect {
		left: number;
		top: number;
		right: number;
		bottom: number;
		width: number;
		height: number;
	}
</script>

<script lang="ts">
	import { Portal } from 'bits-ui';
	import { HARDWARE_DOC_MAP } from '$lib/data/hardwareDocs';
	import {
		CATEGORY_STYLE,
		DOC_TOPIC_HINTS,
		FEATHER_PIN_MAP,
		getFeatherPinLiveStatus,
		isFeatherDetailHoverId,
	} from '$lib/data/featherPinout';
	import { HOVER_ICONS, type HoverIconKey } from '$lib/data/hardwareIcons';
	import { engine } from '$lib/sim/engine.svelte';
	import { rgbToHex } from '$lib/sim/metrics';
	import { Badge } from '$lib/components/ui/badge/index.js';

	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import MousePointerClickIcon from '@lucide/svelte/icons/mouse-pointer-click';

	let {
		activeId,
		anchorRect
	}: {
		activeId: WorkbenchHoverId | null;
		anchorRect: AnchorRect | null;
	} = $props();

	interface HoverStat {
		label: string;
		value: string;
	}

	interface HoverInfo {
		title: string;
		subtitle: string;
		badge: string;
		accentClass: string;
		summary: string;
		stats: HoverStat[];
		liveText: string;
		liveDotColor: string;
		actionHint: string;
		isDoc: boolean;
		icon: HoverIconKey;
	}

	let neoHex = $derived(rgbToHex(engine.neoPixel.r, engine.neoPixel.g, engine.neoPixel.b));

	let info = $derived.by<HoverInfo | null>(() => {
		if (!activeId) return null;

		if (isFeatherDetailHoverId(activeId)) {
			const spec = FEATHER_PIN_MAP[activeId];
			const style = CATEGORY_STYLE[spec.category];
			const live = getFeatherPinLiveStatus(activeId, {
				usbConnected: engine.usbConnected,
				running: engine.running,
				bootloaderMode: engine.bootloaderMode,
				redLedOn: engine.redLedOn,
				lastI2CError: engine.lastI2CError,
				i2cFrames: engine.i2cLog.length,
			});
			return {
				title: spec.title,
				subtitle: spec.subtitle,
				badge: spec.badge,
				accentClass: style.accentClass,
				summary: spec.summary,
				stats: spec.stats,
				liveText: live.text,
				liveDotColor: live.dotColor,
				actionHint: DOC_TOPIC_HINTS[spec.docTopic],
				isDoc: true,
				icon: style.icon,
			};
		}

		switch (activeId) {
			case 'rp2350': {
				const doc = HARDWARE_DOC_MAP.rp2350;
				return {
					title: doc.title,
					subtitle: doc.subtitle,
					badge: doc.badge,
					accentClass: doc.accentClass,
					summary: doc.summary,
					stats: doc.stats.map((s) => ({ label: s.label, value: s.value })),
					liveText: !engine.usbConnected
						? 'Unpowered — plug in USB-C cable to boot RP2350'
						: engine.bootloaderMode
							? 'UF2 Bootloader Active — Mounted RP2350 drive'
							: engine.serialConnected
								? 'Connected to real Feather RP2350 via USB Serial'
								: engine.running
									? `Running MicroZig firmware · ${engine.parsedConfig.pollIntervalMs} ms poll`
									: 'CPU Halted (Paused)',
					liveDotColor: !engine.usbConnected
						? '#64748b'
						: engine.bootloaderMode
							? '#38bdf8'
							: engine.running
								? '#10b981'
								: '#94a3b8',
					actionHint: 'Click for full specs, pinout & code',
					isDoc: true,
					icon: 'cpu'
				};
			}

			case 'bh1750': {
				const doc = HARDWARE_DOC_MAP.bh1750;
				const lux = (engine.latest?.lux ?? engine.env.lux).toFixed(0);
				const addr = `0x${engine.bh1750Address.toString(16).toUpperCase()}`;
				return {
					title: doc.title,
					subtitle: doc.subtitle,
					badge: `I2C · ${addr}`,
					accentClass: doc.accentClass,
					summary: doc.summary,
					stats: doc.stats.map((s) => ({ label: s.label, value: s.value })),
					liveText: engine.bh1750Powered
						? `Powered · ${lux} lx @ ${addr}`
						: !engine.usbConnected
							? 'Unpowered (NO PWR) — plug in USB-C power first'
							: 'Unpowered (NO PWR) — reconnect Cable #1',
					liveDotColor: engine.bh1750Powered ? '#facc15' : '#f43f5e',
					actionHint: 'Click for I2C opcodes, wiring & code',
					isDoc: true,
					icon: 'sun'
				};
			}

			case 'bme280': {
				const doc = HARDWARE_DOC_MAP.bme280;
				const temp = (engine.latest?.temp_c ?? engine.env.tempC).toFixed(1);
				const hum = (engine.latest?.hum_pct ?? engine.env.humPct).toFixed(0);
				const press = (engine.latest?.press_hpa ?? engine.env.pressHpa).toFixed(1);
				const addr = `0x${engine.bme280Address.toString(16).toUpperCase()}`;
				return {
					title: doc.title,
					subtitle: doc.subtitle,
					badge: `I2C · ${addr}`,
					accentClass: doc.accentClass,
					summary: doc.summary,
					stats: doc.stats.map((s) => ({ label: s.label, value: s.value })),
					liveText: engine.bme280Powered
						? `Powered · ${temp}°C · ${hum}% RH · ${press} hPa`
						: !engine.usbConnected
							? 'Unpowered (NO PWR) — plug in USB-C power first'
							: 'Unpowered (NO PWR) — check Cables #1 & #2',
					liveDotColor: engine.bme280Powered ? '#10b981' : '#f43f5e',
					actionHint: 'Click for registers, wiring & code',
					isDoc: true,
					icon: 'thermometer'
				};
			}

			case 'i2c': {
				const doc = HARDWARE_DOC_MAP.i2c;
				return {
					title: doc.title,
					subtitle: doc.subtitle,
					badge: doc.badge,
					accentClass: doc.accentClass,
					summary: doc.summary,
					stats: doc.stats.map((s) => ({ label: s.label, value: s.value })),
					liveText: engine.lastI2CError
						? `Bus Fault: ${engine.lastI2CError}`
						: `I2C1 Active · GP2 (SDA) / GP3 (SCL) · ${engine.i2cLog.length} frames`,
					liveDotColor: engine.lastI2CError ? '#f43f5e' : '#38bdf8',
					actionHint: 'Click for pinout, protocol & code',
					isDoc: true,
					icon: 'cable'
				};
			}

			case 'led_d7': {
				return {
					title: 'Red User LED (GPIO 7 / D7)',
					subtitle: 'Onboard digital heartbeat & liveness indicator',
					badge: 'GPIO 7 · Output',
					accentClass: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
					summary:
						'Simple push-pull digital LED on GPIO 7 with a built-in current-limiting resistor. Toggles every sensor poll cycle to prove firmware is alive.',
					stats: [
						{ label: 'Pin', value: 'GPIO 7 (D7)' },
						{ label: 'Drive Mode', value: '3.3 V Push-Pull' },
						{ label: 'Rec. Current', value: '≤ 8 mA' },
						{ label: 'Live Logic', value: engine.redLedOn ? 'HIGH (ON)' : 'LOW (OFF)' }
					],
					liveText: engine.redLedOn ? 'LED D7 is currently ON (3.3 V)' : 'LED D7 is currently OFF (0 V)',
					liveDotColor: engine.redLedOn ? '#ff3b5c' : '#64748b',
					actionHint: 'Click for GPIO & NeoPixel docs',
					isDoc: true,
					icon: 'sparkles'
				};
			}

			case 'neopixel': {
				return {
					title: 'Addressable RGB NeoPixel (GPIO 21)',
					subtitle: 'WS2812B 24-bit RGB status LED driven by RP2350 PIO',
					badge: 'GPIO 21 · RGB',
					accentClass: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
					summary:
						'Reflects live room state at a glance—Emerald for comfortable conditions, Indigo for dark room, and Red when temperature exceeds your warning threshold.',
					stats: [
						{ label: 'Data Pin', value: 'GPIO 21' },
						{ label: 'Protocol', value: 'WS2812B 800 kHz' },
						{ label: 'RP2350 Driver', value: 'PIO State Machine' },
						{ label: 'Live Color', value: neoHex.toUpperCase() }
					],
					liveText: `RGB(${engine.neoPixel.r}, ${engine.neoPixel.g}, ${engine.neoPixel.b}) · ${neoHex.toUpperCase()}`,
					liveDotColor: neoHex,
					actionHint: 'Click for GPIO & NeoPixel docs',
					isDoc: true,
					icon: 'sparkles'
				};
			}

			case 'usb_cable': {
				return {
					title: 'USB-C 5 V Power & Data Cable',
					subtitle: 'Supplies regulated 3.3 V power and USB-CDC link to Feather RP2350',
					badge: engine.usbConnected ? '5 V Connected' : 'POWER OFF',
					accentClass: engine.usbConnected
						? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
						: 'border-amber-500/45 bg-amber-500/15 text-amber-800 dark:text-amber-300',
					summary:
						'Plugging in USB-C energizes the Feather RP2350 LDO (5 V → 3.3 V), boots the MicroZig firmware, and powers the STEMMA QT I2C1 bus.',
					stats: [
						{ label: 'Supply Rail', value: engine.usbConnected ? '5 V → 3.3 V OK' : '0 V (Off)' },
						{ label: 'MCU State', value: engine.usbConnected ? 'Powered On' : 'Unpowered' }
					],
					liveText: engine.usbConnected
						? 'USB-C 5 V power active — Feather RP2350 online'
						: 'USB-C cable unplugged — click to power on the board',
					liveDotColor: engine.usbConnected ? '#10b981' : '#f59e0b',
					actionHint: engine.usbConnected
						? 'Click cable to unplug USB-C power'
						: 'Click cable to plug in USB-C power',
					isDoc: false,
					icon: 'usb'
				};
			}

			case 'usb_c': {
				return {
					title: 'USB-C Power, Flashing & Web Serial',
					subtitle: '5 V power input, UF2 mass-storage bootloader & USB-CDC telemetry',
					badge: engine.usbConnected ? 'USB-C · 115200' : 'NO POWER',
					accentClass: 'border-purple-500/35 bg-purple-500/10 text-purple-700 dark:text-purple-300',
					summary:
						'Powers the Feather RP2350 and STEMMA QT sensors, mounts the RP2350 UF2 drive during bootloader mode, and streams newline-delimited JSON telemetry into your browser.',
					stats: [
						{ label: 'USB Spec', value: 'USB 1.1 FS' },
						{ label: 'Power Rail', value: '5 V → 3.3 V LDO' },
						{ label: 'Telemetry', value: 'NDJSON @ 115200' },
						{
							label: 'Link Mode',
							value: !engine.usbConnected
								? 'Unplugged'
								: engine.serialConnected
									? 'Physical USB'
									: 'Virtual CDC'
						}
					],
					liveText: !engine.usbConnected
						? 'USB-C unpowered — click to plug in 5 V power'
						: engine.bootloaderMode
							? 'Mounted USB mass-storage drive "RP2350"'
							: engine.serialConnected
								? 'Streaming live telemetry from physical hardware'
								: 'Virtual USB-C connected (5 V power active)',
					liveDotColor: !engine.usbConnected
						? '#f59e0b'
						: engine.bootloaderMode
							? '#38bdf8'
							: '#10b981',
					actionHint: engine.usbConnected
						? 'Click for USB-C & HSTX docs'
						: 'Click to plug in USB-C power',
					isDoc: engine.usbConnected,
					icon: 'usb'
				};
			}

			case 'hstx': {
				return {
					title: '22-Pin HSTX High-Speed Port',
					subtitle: 'RP2350 High-Speed Serial Transmit FPC Connector',
					badge: 'GP12..19 · DVI',
					accentClass: 'border-purple-500/35 bg-purple-500/10 text-purple-700 dark:text-purple-300',
					summary:
						'New silicon peripheral on RP2350 that streams TMDS-encoded DVI video or high-speed parallel data using DMA—without tying up the CPU cores or PIO blocks.',
					stats: [
						{ label: 'GPIO Pins', value: 'GP12 – GP19' },
						{ label: 'Lanes', value: '4 Differential Pairs' },
						{ label: 'Connector', value: '22-pin 0.5mm FPC' },
						{ label: 'Data Path', value: 'DMA-Driven' }
					],
					liveText: 'Ready for Adafruit DVI / high-speed FPC breakout',
					liveDotColor: '#a855f7',
					actionHint: 'Click for USB-C & HSTX docs',
					isDoc: true,
					icon: 'usb'
				};
			}

			case 'bootsel': {
				return {
					title: 'BOOTSEL Button',
					subtitle: 'Selects RP2350 USB UF2 Bootloader on Reset',
					badge: engine.bootselPressed ? 'HELD DOWN' : 'Released',
					accentClass: engine.bootselPressed
						? 'border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-300'
						: 'border-border bg-muted/60 text-muted-foreground',
					summary:
						'Hold BOOTSEL and then click RESET to enter the unbrickable RP2350 ROM bootloader and mount the virtual RP2350 UF2 flash drive.',
					stats: [
						{ label: 'Button State', value: engine.bootselPressed ? 'HELD' : 'Released' },
						{ label: 'Bootrom', value: engine.bootloaderMode ? 'UF2 Active' : 'Normal' }
					],
					liveText: engine.bootselPressed
						? 'BOOTSEL held — click RESET next to enter UF2 mode'
						: 'Click to hold BOOTSEL down before pressing RESET',
					liveDotColor: engine.bootselPressed ? '#f59e0b' : '#94a3b8',
					actionHint: engine.bootselPressed
						? 'Click to release BOOTSEL'
						: 'Click to hold BOOTSEL down',
					isDoc: false,
					icon: 'power'
				};
			}

			case 'reset': {
				return {
					title: 'Hardware RESET Button',
					subtitle: 'Pulls RP2350 RUN pin low to restart silicon',
					badge: 'RUN Pin',
					accentClass: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
					summary:
						'Triggers a hardware reboot of the Feather RP2350. If BOOTSEL is currently held down, the chip boots straight into UF2 Bootloader mode.',
					stats: [
						{
							label: 'Next Action',
							value: engine.bootselPressed ? 'Enter UF2 Mode' : 'Restart Firmware'
						},
						{ label: 'CPU State', value: engine.running ? 'Running' : 'Paused' }
					],
					liveText: engine.bootselPressed
						? 'BOOTSEL is held — RESET will mount UF2 bootloader!'
						: 'Normal reboot (hold BOOTSEL first for UF2 mode)',
					liveDotColor: engine.bootselPressed ? '#38bdf8' : '#fb7185',
					actionHint: 'Click to trigger hardware RESET',
					isDoc: false,
					icon: 'reset'
				};
			}

			case 'cable1': {
				return {
					title: 'STEMMA QT Cable #1 (ADA-4210)',
					subtitle: '100 mm JST-SH 4-Wire · Feather RP2350 → BH1750',
					badge: engine.cable1Connected ? 'Connected' : 'UNPLUGGED',
					accentClass: engine.cable1Connected
						? 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300'
						: 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300',
					summary:
						'Carries GND (Black), 3.3 V (Red), SDA GP2 (Blue), and SCL GP3 (Yellow). Unplugging cuts power and I2C communication to BOTH daisy-chained sensors.',
					stats: [
						{ label: 'Link', value: 'Feather ⇄ BH1750' },
						{
							label: 'Downstream',
							value: engine.cable1Connected ? 'BH1750 + BME280' : 'Both Offline'
						}
					],
					liveText: engine.cable1Connected
						? '3.3 V rail & I2C1 bus active across both sensors'
						: 'Unplugged — both sensors unpowered (I2C NACK)',
					liveDotColor: engine.cable1Connected ? '#38bdf8' : '#f43f5e',
					actionHint: engine.cable1Connected
						? 'Click cable to unplug and test I2C fault'
						: 'Click cable to plug back in',
					isDoc: false,
					icon: 'cable'
				};
			}

			case 'cable2': {
				return {
					title: 'STEMMA QT Cable #2 (ADA-4210)',
					subtitle: '100 mm JST-SH Daisy-Chain · BH1750 → BME280',
					badge: engine.cable2Connected ? 'Connected' : 'UNPLUGGED',
					accentClass: engine.cable2Connected
						? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
						: 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300',
					summary:
						'Daisy-chains 3.3 V power and shared I2C1 SDA/SCL lines from the BH1750 breakout to the BME280. Unplugging drops only the BME280 while BH1750 keeps running.',
					stats: [
						{ label: 'Link', value: 'BH1750 ⇄ BME280' },
						{ label: 'BME280 Power', value: engine.bme280Powered ? '3.3 V OK' : 'NO PWR' }
					],
					liveText: engine.bme280Powered
						? 'BME280 powered & responding on I2C1'
						: engine.cable2Connected
							? 'Cable #2 plugged in, but Cable #1 is unplugged'
							: 'Unplugged — BME280 offline while BH1750 stays active',
					liveDotColor: engine.bme280Powered ? '#10b981' : '#f43f5e',
					actionHint: engine.cable2Connected
						? 'Click cable to unplug BME280'
						: 'Click cable to reconnect BME280',
					isDoc: false,
					icon: 'cable'
				};
			}

			case 'bh1750_addr': {
				const addr = `0x${engine.bh1750Address.toString(16).toUpperCase()}`;
				const expected = `0x${engine.parsedConfig.bh1750Addr.toString(16).toUpperCase()}`;
				const mismatch = engine.bh1750Address !== engine.parsedConfig.bh1750Addr;
				return {
					title: 'BH1750 ADDR I2C Address Jumper',
					subtitle: 'Selects 7-bit I2C address for the BH1750 light sensor',
					badge: `ADDR · ${addr}`,
					accentClass: mismatch
						? 'border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-300'
						: 'border-yellow-500/35 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300',
					summary:
						'Pulling the ADDR pin HIGH changes the BH1750 hardware address from 0x23 to 0x5C. Flip it to observe an I2C address mismatch NACK unless firmware matches.',
					stats: [
						{ label: 'Hardware Addr', value: addr },
						{ label: 'Firmware Addr', value: expected }
					],
					liveText: mismatch
						? `Address mismatch (${addr} ≠ ${expected}) — causing I2C NACK`
						: `Matched with firmware config (${addr})`,
					liveDotColor: mismatch ? '#f59e0b' : '#22c55e',
					actionHint: `Click to switch ADDR to ${engine.bh1750AddrHigh ? '0x23 (LOW)' : '0x5C (HIGH)'}`,
					isDoc: false,
					icon: 'jumper'
				};
			}

			case 'bme280_addr': {
				const addr = `0x${engine.bme280Address.toString(16).toUpperCase()}`;
				const expected = `0x${engine.parsedConfig.bme280Addr.toString(16).toUpperCase()}`;
				const mismatch = engine.bme280Address !== engine.parsedConfig.bme280Addr;
				return {
					title: 'BME280 SDO I2C Address Jumper',
					subtitle: 'Selects 7-bit I2C address for the Bosch BME280 sensor',
					badge: `SDO · ${addr}`,
					accentClass: mismatch
						? 'border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-300'
						: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
					summary:
						'Pulling SDO HIGH changes the BME280 hardware address from 0x76 to 0x77. Useful for running two BME280 breakouts on one bus or testing NACK errors.',
					stats: [
						{ label: 'Hardware Addr', value: addr },
						{ label: 'Firmware Addr', value: expected }
					],
					liveText: mismatch
						? `Address mismatch (${addr} ≠ ${expected}) — causing I2C NACK`
						: `Matched with firmware config (${addr})`,
					liveDotColor: mismatch ? '#f59e0b' : '#22c55e',
					actionHint: `Click to switch SDO to ${engine.bme280SdoHigh ? '0x76 (LOW)' : '0x77 (HIGH)'}`,
					isDoc: false,
					icon: 'jumper'
				};
			}
		}
	});

	let iconMeta = $derived(info ? HOVER_ICONS[info.icon] : null);
	let HoverIcon = $derived(iconMeta?.icon ?? null);

	let cardWidth = $state(356);
	let cardHeight = $state(250);

	let pos = $derived.by(() => {
		if (!anchorRect || typeof window === 'undefined') {
			return { left: 0, top: 0, arrowX: 178, placement: 'top' as 'top' | 'bottom' };
		}

		const gap = 12;
		const margin = 12;
		const vw = window.innerWidth;
		const vh = window.innerHeight;
		const w = Math.min(cardWidth || 356, vw - margin * 2);
		const h = cardHeight || 250;

		const centerX = anchorRect.left + anchorRect.width / 2;
		const left = Math.max(margin, Math.min(vw - w - margin, centerX - w / 2));
		const arrowX = Math.max(20, Math.min(w - 20, centerX - left));

		const spaceAbove = anchorRect.top - margin;
		const spaceBelow = vh - anchorRect.bottom - margin;

		let placement: 'top' | 'bottom' = 'top';
		let top = anchorRect.top - h - gap;

		if (spaceAbove < h + gap && spaceBelow >= spaceAbove) {
			placement = 'bottom';
			top = anchorRect.bottom + gap;
		}

		top = Math.max(margin, Math.min(vh - h - margin, top));

		return { left, top, arrowX, placement };
	});
</script>

{#if info && anchorRect}
	<Portal>
		<div
			role="tooltip"
			bind:offsetWidth={cardWidth}
			bind:offsetHeight={cardHeight}
			style="left: {pos.left}px; top: {pos.top}px;"
			class="pointer-events-none fixed z-50 w-[356px] max-w-[calc(100vw-24px)]"
		>
			<div
				class="relative rounded-xl border border-border bg-popover/96 text-popover-foreground shadow-2xl ring-1 ring-black/5 backdrop-blur-md animate-in fade-in-0 zoom-in-95 duration-150 dark:ring-white/10"
			>
				<!-- Pointer Arrow -->
				{#if pos.placement === 'top'}
					<div
						style="left: {pos.arrowX}px;"
						class="absolute -bottom-[5px] size-2.5 -translate-x-1/2 rotate-45 border-r border-b border-border bg-popover"
					></div>
				{:else}
					<div
						style="left: {pos.arrowX}px;"
						class="absolute -top-[5px] size-2.5 -translate-x-1/2 rotate-45 border-t border-l border-border bg-popover"
					></div>
				{/if}

				<!-- Header -->
				<div class="border-b border-border/70 px-3.5 pt-3 pb-2">
					<div class="flex items-start justify-between gap-2">
						<div class="flex min-w-0 items-center gap-1.5">
							<span
								class="flex size-5 shrink-0 items-center justify-center rounded-md bg-muted text-foreground"
							>
								{#if HoverIcon && iconMeta}
									<HoverIcon class="size-3 {iconMeta.colorClass}" />
								{/if}
							</span>
							<h4 class="text-xs font-bold leading-snug tracking-tight text-foreground">
								{info.title}
							</h4>
						</div>
						<Badge
							variant="outline"
							class="h-4.5 shrink-0 px-1.5 font-mono text-[10px] font-semibold {info.accentClass}"
						>
							{info.badge}
						</Badge>
					</div>
					<p class="mt-0.5 text-[11px] leading-snug text-muted-foreground">
						{info.subtitle}
					</p>
				</div>

				<!-- Body -->
				<div class="flex flex-col gap-2.5 px-3.5 py-2.5">
					<!-- Live Status Strip -->
					<div
						class="flex items-center gap-2 rounded-md border border-border/70 bg-muted/45 px-2.5 py-1.5 text-[11px]"
					>
						<span
							class="size-2 shrink-0 rounded-full"
							style="background-color: {info.liveDotColor}; box-shadow: 0 0 6px {info.liveDotColor};"
						></span>
						<span class="truncate font-mono text-[10.5px] font-medium text-foreground">
							{info.liveText}
						</span>
					</div>

					<!-- Concise Summary -->
					<p class="text-[11.5px] leading-relaxed text-muted-foreground">
						{info.summary}
					</p>

					<!-- Key Stats Grid -->
					<div class="grid grid-cols-2 gap-1.5">
						{#each info.stats as stat}
							<div class="rounded-md border border-border/70 bg-muted/35 px-2 py-1.5">
								<div class="text-[9.5px] font-medium uppercase tracking-wider text-muted-foreground">
									{stat.label}
								</div>
								<div class="mt-0.5 truncate font-mono text-[11px] font-semibold text-foreground">
									{stat.value}
								</div>
							</div>
						{/each}
					</div>
				</div>

				<!-- Footer Action Hint -->
				<div
					class="flex items-center gap-1.5 rounded-b-xl border-t border-border/70 bg-muted/30 px-3.5 py-1.5 text-[10.5px] font-medium text-muted-foreground"
				>
					{#if info.isDoc}
						<BookOpenIcon class="size-3 shrink-0 text-amber-600 dark:text-amber-400" />
					{:else}
						<MousePointerClickIcon class="size-3 shrink-0 text-sky-600 dark:text-sky-400" />
					{/if}
					<span>{info.actionHint}</span>
				</div>
			</div>
		</div>
	</Portal>
{/if}
