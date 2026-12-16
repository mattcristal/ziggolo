<script lang="ts">
	import { docsDialog } from '$lib/stores/docsDialog.svelte';
	import ChipExplorer from './ChipExplorer.svelte';
	import { rpDetails, adcExample, datasheet, featherPinouts, hstxNote, rpStats } from '$lib/data/hardwareDocs';
	import GlossaryTerm from '$lib/components/GlossaryTerm.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';

	import CpuIcon from '@lucide/svelte/icons/cpu';
	import MemoryStickIcon from '@lucide/svelte/icons/memory-stick';
	import HardDriveIcon from '@lucide/svelte/icons/hard-drive';
	import BlocksIcon from '@lucide/svelte/icons/blocks';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import CableIcon from '@lucide/svelte/icons/cable';
	import RocketIcon from '@lucide/svelte/icons/rocket';
	import ArrowLeftRightIcon from '@lucide/svelte/icons/arrow-left-right';
	import GaugeIcon from '@lucide/svelte/icons/gauge';
	import ActivityIcon from '@lucide/svelte/icons/activity';
	import MonitorIcon from '@lucide/svelte/icons/monitor';

	const cards = [
		{ ...rpStats.cores, Icon: CpuIcon },
		{ ...rpStats.sram, Icon: MemoryStickIcon },
		{ ...rpStats.flash, Icon: HardDriveIcon },
		{ ...rpStats.pio, Icon: BlocksIcon }
	];

	interface PeripheralItem {
		name: string;
		spec: string;
		nickname: string;
		explain: string;
		examples: string[];
		iconBg: string;
		badgeClass: string;
		kind: 'gpio' | 'i2c' | 'spi' | 'uart' | 'adc' | 'pwm' | 'hstx';
	}

	const PERIPHERALS: PeripheralItem[] = [
		{
			name: 'GPIO Pins',
			spec: '30 or 48 on chip',
			nickname: 'Read or set a digital signal',
			explain: 'A general-purpose input can detect a button press. An output can switch the red LED on or off.',
			examples: ['Blinking LEDs', 'Arcade buttons', 'Door alarms'],
			iconBg: 'border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300',
			badgeClass: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
			kind: 'gpio'
		},
		{
			name: 'I2C',
			spec: '2 controllers',
			nickname: 'Share two signal wires',
			explain: 'The Feather uses one wire for data and one for timing. Each sensor on the same bus needs a distinct address.',
			examples: ['Light sensor (BH1750)', 'Weather sensor (BME280)', 'Mini OLED screens'],
			iconBg: 'border-sky-500/35 bg-sky-500/15 text-sky-700 dark:text-sky-300',
			badgeClass: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
			kind: 'i2c'
		},
		{
			name: 'SPI',
			spec: '2 controllers',
			nickname: 'Transfer data with a clock',
			explain: 'A clock sets the pace for sending bits. A separate select signal usually chooses which device responds.',
			examples: ['Color game displays', 'MicroSD card readers', 'Wi-Fi & radio chips'],
			iconBg: 'border-violet-500/35 bg-violet-500/15 text-violet-700 dark:text-violet-300',
			badgeClass: 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300',
			kind: 'spi'
		},
		{
			name: 'UART',
			spec: '2× serial ports',
			nickname: 'Send and receive serial data',
			explain: 'One pin sends bits (TX) and another receives them (RX). Both devices need matching timing settings.',
			examples: ['GPS trackers', 'Bluetooth modules', 'Live chat with a laptop'],
			iconBg: 'border-teal-500/35 bg-teal-500/15 text-teal-700 dark:text-teal-300',
			badgeClass: 'border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300',
			kind: 'uart'
		},
		{
			name: '12-bit ADC',
			spec: 'Up to 500,000 samples/s total',
			nickname: 'Convert voltage to a number',
			explain: adcExample,
			examples: ['Gamepad joysticks', 'Volume knobs', 'Plant soil & sound sensors'],
			iconBg: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
			badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
			kind: 'adc'
		},
		{
			name: 'PWM',
			spec: '24 channels',
			nickname: 'Adjust the width of pulses',
			explain: 'Pulse-width modulation switches an output on and off repeatedly. Keeping it on for more of each cycle makes an LED appear brighter.',
			examples: ['Smooth glowing LEDs', 'Robot servo arms', 'Retro chiptune buzzers'],
			iconBg: 'border-rose-500/35 bg-rose-500/15 text-rose-700 dark:text-rose-300',
			badgeClass: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
			kind: 'pwm'
		},
		{
			name: 'HSTX',
			spec: 'High-Speed Output',
			nickname: 'Send display signals',
			explain: hstxNote,
			examples: ['Retro pixel-art games on a monitor', 'Big live sensor dashboards over DVI'],
			iconBg: 'border-orange-500/35 bg-orange-500/15 text-orange-700 dark:text-orange-300',
			badgeClass: 'border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300',
			kind: 'hstx'
		}
	];
</script>

<div class="flex flex-col gap-5">
	<ChipExplorer engine={docsDialog.engine} />
	<div
		class="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-card to-sky-500/10 p-5"
	>
		<div class="grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.95fr)]">
			<div class="space-y-3">
				<h3 class="text-base font-bold">What makes the red light blink?</h3>
				<p class="text-sm leading-relaxed">
					The Feather is the board. The <GlossaryTerm term="rp2350" /> is the chip on it.
					Inside the chip, a processor (<GlossaryTerm term="cpu" />) follows instructions.
					The chip also has working memory and circuits that talk to devices.
					Together these parts form a <GlossaryTerm term="microcontroller" label="microcontroller" />.
				</p>
				<p class="text-sm leading-relaxed">
					The program stored on the board is called <GlossaryTerm term="firmware" label="firmware" />.
					In the bundled program, each pass through the sensor loop switches pin GPIO 7
					between high and low. The board connects that pin to the red LED, so the light blinks.
				</p>
			</div>
			<!-- Illustrated RP2350 Silicon Diagram -->
			<div class="rounded-xl border border-border/80 bg-zinc-950/95 p-3 shadow-inner">
				<svg
					viewBox="0 0 320 185"
					class="block h-auto w-full select-none"
					role="img"
					aria-label="Diagram of the RP2350 chip connecting two CPU cores, memory, and PIO blocks to sensors, knobs, outputs and screens"
				>
					<defs>
						<linearGradient id="rp-chip-grad" x1="0" y1="0" x2="1" y2="1">
							<stop offset="0%" stop-color="#1e293b" />
							<stop offset="100%" stop-color="#0f172a" />
						</linearGradient>
					</defs>

					<!-- Connecting signal lines to outside gadgets -->
					<!-- Top-left: Sensors -->
					<path d="M 68 42 L 106 42 L 106 62" stroke="#38bdf8" stroke-width="2" fill="none" stroke-dasharray="4 3" />
					<!-- Bottom-left: Buttons/Knobs -->
					<path d="M 68 142 L 106 142 L 106 122" stroke="#10b981" stroke-width="2" fill="none" stroke-dasharray="4 3" />
					<!-- Top-right: LEDs/Motors -->
					<path d="M 252 42 L 214 42 L 214 62" stroke="#fb7185" stroke-width="2" fill="none" stroke-dasharray="4 3" />
					<!-- Bottom-right: Screen -->
					<path d="M 252 142 L 214 142 L 214 122" stroke="#f59e0b" stroke-width="2" fill="none" stroke-dasharray="4 3" />

					<!-- Outside gadget bubbles -->
					<g transform="translate(8, 22)">
						<rect width="62" height="38" rx="8" fill="#0c4a6e" fill-opacity="0.55" stroke="#38bdf8" stroke-width="1.2" />
						<text x="31" y="18" text-anchor="middle" fill="#bae6fd" font-size="9" font-weight="700" font-family="var(--font-sans)">Sensors</text>
						<text x="31" y="30" text-anchor="middle" fill="#7dd3fc" font-size="7.5" font-family="var(--font-mono)">I2C · SPI</text>
					</g>

					<g transform="translate(8, 122)">
						<rect width="62" height="38" rx="8" fill="#064e3b" fill-opacity="0.55" stroke="#10b981" stroke-width="1.2" />
						<text x="31" y="18" text-anchor="middle" fill="#a7f3d0" font-size="9" font-weight="700" font-family="var(--font-sans)">Knobs</text>
						<text x="31" y="30" text-anchor="middle" fill="#6ee7b7" font-size="7.5" font-family="var(--font-mono)">ADC · GPIO</text>
					</g>

					<g transform="translate(250, 22)">
						<rect width="62" height="38" rx="8" fill="#4c0519" fill-opacity="0.55" stroke="#fb7185" stroke-width="1.2" />
						<text x="31" y="18" text-anchor="middle" fill="#fecdd3" font-size="9" font-weight="700" font-family="var(--font-sans)">Outputs</text>
						<text x="31" y="30" text-anchor="middle" fill="#fda4af" font-size="7.5" font-family="var(--font-mono)">PWM · LED</text>
					</g>

					<g transform="translate(250, 122)">
						<rect width="62" height="38" rx="8" fill="#451a03" fill-opacity="0.6" stroke="#f59e0b" stroke-width="1.2" />
						<text x="31" y="18" text-anchor="middle" fill="#fde68a" font-size="9" font-weight="700" font-family="var(--font-sans)">Screen</text>
						<text x="31" y="30" text-anchor="middle" fill="#fcd34d" font-size="7.5" font-family="var(--font-mono)">HSTX · DVI</text>
					</g>

					<!-- Chip silver edge pins -->
					{#each Array(8) as _, i}
						<rect x={112 + i * 13} y="30" width="5" height="9" rx="1" fill="#94a3b8" />
						<rect x={112 + i * 13} y="146" width="5" height="9" rx="1" fill="#94a3b8" />
						<rect x="92" y={48 + i * 12} width="9" height="4.5" rx="1" fill="#94a3b8" />
						<rect x="219" y={48 + i * 12} width="9" height="4.5" rx="1" fill="#94a3b8" />
					{/each}

					<!-- Main RP2350 Silicon Package -->
					<rect x="100" y="38" width="120" height="109" rx="10" fill="url(#rp-chip-grad)" stroke="#f59e0b" stroke-width="1.8" />
					<text x="160" y="54" text-anchor="middle" fill="#fde68a" font-size="10" font-weight="800" font-family="var(--font-mono)">RP2350</text>

					<!-- Two CPU Cores inside -->
					<rect x="109" y="61" width="47" height="32" rx="5" fill="#f59e0b" fill-opacity="0.2" stroke="#f59e0b" stroke-width="1.1" />
					<text x="132.5" y="75" text-anchor="middle" fill="#fef3c7" font-size="8.5" font-weight="700" font-family="var(--font-mono)">CORE 0</text>
					<text x="132.5" y="86" text-anchor="middle" fill="#fcd34d" font-size="7" font-family="var(--font-mono)">≤150 MHz</text>

					<rect x="164" y="61" width="47" height="32" rx="5" fill="#38bdf8" fill-opacity="0.2" stroke="#38bdf8" stroke-width="1.1" />
					<text x="187.5" y="75" text-anchor="middle" fill="#e0f2fe" font-size="8.5" font-weight="700" font-family="var(--font-mono)">CORE 1</text>
					<text x="187.5" y="86" text-anchor="middle" fill="#7dd3fc" font-size="7" font-family="var(--font-mono)">≤150 MHz</text>

					<!-- SRAM & PIO inside -->
					<rect x="109" y="100" width="47" height="37" rx="5" fill="#10b981" fill-opacity="0.16" stroke="#10b981" stroke-width="1" />
					<text x="132.5" y="116" text-anchor="middle" fill="#a7f3d0" font-size="8" font-weight="700" font-family="var(--font-mono)">520 KB</text>
					<text x="132.5" y="128" text-anchor="middle" fill="#6ee7b7" font-size="7" font-family="var(--font-sans)">SRAM</text>

					<rect x="164" y="100" width="47" height="37" rx="5" fill="#a855f7" fill-opacity="0.18" stroke="#a855f7" stroke-width="1" />
					<text x="187.5" y="116" text-anchor="middle" fill="#e9d5ff" font-size="8" font-weight="700" font-family="var(--font-mono)">3 blocks</text>
					<text x="187.5" y="128" text-anchor="middle" fill="#d8b4fe" font-size="7" font-family="var(--font-sans)">PIO · 4 each</text>
				</svg>
			</div>
		</div>
	</div>
	<section class="space-y-2 rounded-xl bg-muted/50 p-4 text-sm">
		<h3 class="font-semibold">Try it on the virtual Feather</h3>
		<p>Watch the red LED in My Board, then pause the simulation. The LED holds its last state because the loop has stopped switching the pin.</p>
		<p class="text-muted-foreground">Ziggolo models the sensor loop using supported settings from the editor. It does not execute RP2350 instructions or measure clock cycles. Flash &amp; Run changes the virtual board only.</p>
	</section>

	<div class="grid gap-3 sm:grid-cols-2">
		{#each cards as card (card.label)}
			<div class="space-y-1 rounded-xl border p-4">
				<h4 class="flex items-center gap-2 text-sm font-semibold">
					<card.Icon class="size-4 text-amber-600 dark:text-amber-400" />
					{card.label} · {card.value}
				</h4>
				<p class="text-sm text-muted-foreground">{card.hint}</p>
			</div>
		{/each}
	</div>
	<details class="space-y-3 rounded-xl border p-4 text-sm">
		<summary class="cursor-pointer font-semibold">How the two cores start</summary>
		<p>Each <GlossaryTerm term="core" label="processor core" /> can follow its own instructions.
			{rpDetails.startup.detail} The bundled sensor program leaves Core 1 waiting in a low-power state.</p>
		<p>Each core position can use one of two processor designs. Each design understands a different set of instructions, so the firmware must match. These are the two usual configurations.</p>
		<!-- Visual Switch Illustration -->
		<div class="mb-4 rounded-xl border border-border/70 bg-zinc-950/90 px-3 py-2.5">
			<svg
				viewBox="0 0 560 92"
				class="block h-auto w-full select-none"
				role="img"
				aria-label="Illustration showing RP2350 choosing between Arm Cortex-M33 cores and open-source Hazard3 RISC-V cores"
			>
				<!-- Left: ARM Box -->
				<rect x="10" y="12" width="185" height="68" rx="10" fill="#0c4a6e" fill-opacity="0.45" stroke="#38bdf8" stroke-width="1.4" />
				<text x="102" y="34" text-anchor="middle" fill="#e0f2fe" font-size="11.5" font-weight="700" font-family="var(--font-sans)">Arm Cortex-M33 (×2)</text>
				<text x="102" y="51" text-anchor="middle" fill="#7dd3fc" font-size="9.5" font-family="var(--font-sans)">Armv8-M Mainline</text>
				<text x="102" y="66" text-anchor="middle" fill="#94a3b8" font-size="8.5" font-family="var(--font-mono)">Floating-point hardware</text>

				<!-- Middle Switch Pill -->
				<line x1="196" y1="46" x2="232" y2="46" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 3" />
				<line x1="328" y1="46" x2="364" y2="46" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 3" />
				<rect x="232" y="24" width="96" height="44" rx="22" fill="#1e293b" stroke="#94a3b8" stroke-width="1.4" />
				<circle cx="256" cy="46" r="10" fill="#38bdf8" fill-opacity="0.85" />
				<circle cx="304" cy="46" r="10" fill="#f59e0b" fill-opacity="0.85" />
				<text x="280" y="49" text-anchor="middle" fill="#f8fafc" font-size="9" font-weight="800" font-family="var(--font-mono)">OR</text>

				<!-- Right: RISC-V Box -->
				<rect x="365" y="12" width="185" height="68" rx="10" fill="#451a03" fill-opacity="0.55" stroke="#f59e0b" stroke-width="1.4" />
				<text x="457" y="34" text-anchor="middle" fill="#fef3c7" font-size="11.5" font-weight="700" font-family="var(--font-sans)">Hazard3 RISC-V (×2)</text>
				<text x="457" y="51" text-anchor="middle" fill="#fcd34d" font-size="9.5" font-family="var(--font-sans)">Open-source core</text>
				<text x="457" y="66" text-anchor="middle" fill="#94a3b8" font-size="8.5" font-family="var(--font-mono)">Pronounced "risk-five"</text>
			</svg>
		</div>
		<p>At startup the boot ROM can read the firmware’s architecture marker and reset both cores to switch architectures. Hardware also allows a separate choice per core at reset. Mixing Arm and RISC-V requires two program images. At most two cores run at once. The Cortex-M33 includes hardware for floating-point math and supports TrustZone to separate secure and non-secure code. Hazard3 implements the open RISC-V instruction set.</p>
		<div class="flex flex-wrap gap-3">
			<a class="underline" href={datasheet + '#page=309'} target="_blank" rel="noreferrer">Datasheet §3.9 · Architecture selection</a>
			<a class="underline" href={datasheet + '#page=345'} target="_blank" rel="noreferrer">§5.3 · Starting Core 1</a>
		</div>
	</details>

	<details class="space-y-3 rounded-xl border p-4 text-sm">
		<summary class="cursor-pointer font-semibold">Pins and built-in circuits</summary>
		<p>A circuit that handles a job for the processor is called a <GlossaryTerm term="peripheral" label="peripheral" />.
			{rpDetails.pins.detail} On boards with extra PSRAM memory, GPIO 8 selects that memory and must stay reserved.</p>
		<p>For example, the Feather connects A0 to GPIO 26 for voltage measurements. The BH1750 and BME280 send digital readings over I2C instead.</p>
		<div class="flex flex-wrap gap-3">
			<a class="underline" href={featherPinouts} target="_blank" rel="noreferrer">Adafruit Feather pinouts</a>
			<a class="underline" href={datasheet + '#page=791'} target="_blank" rel="noreferrer">Datasheet §11 · PIO</a>
			<a class="underline" href={datasheet + '#page=963'} target="_blank" rel="noreferrer">§12.4 · ADC</a>
		</div>
		<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
			{#each PERIPHERALS as p (p.kind)}
				<div
					class="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-amber-500/35 {p.kind === 'hstx'
						? 'md:col-span-2'
						: ''}"
				>
					<div class="space-y-2.5">
						<!-- Card Title Row -->
						<div class="flex flex-wrap items-start justify-between gap-3">
							<div class="flex items-center gap-2.5">
								<span
									class="flex size-10 shrink-0 items-center justify-center rounded-xl border {p.iconBg}"
								>
									{#if p.kind === 'gpio'}
										<ZapIcon class="size-5" />
									{:else if p.kind === 'i2c'}
										<CableIcon class="size-5" />
									{:else if p.kind === 'spi'}
										<RocketIcon class="size-5" />
									{:else if p.kind === 'uart'}
										<ArrowLeftRightIcon class="size-5" />
									{:else if p.kind === 'adc'}
										<GaugeIcon class="size-5" />
									{:else if p.kind === 'pwm'}
										<ActivityIcon class="size-5" />
									{:else}
										<MonitorIcon class="size-5" />
									{/if}
								</span>
								<div>
									<div class="flex flex-wrap items-center gap-1.5">
										<h4 class="text-sm font-bold text-foreground">{p.name}</h4>
										<Badge variant="outline" class="h-4.5 px-1.5 font-mono text-[10px] {p.badgeClass}">
											{p.spec}
										</Badge>
									</div>
									<div class="text-xs font-semibold text-foreground/80">
										{p.nickname}
									</div>
								</div>
							</div>
							<!-- Mini visual waveform/wire cue -->
							{#if p.kind === 'adc'}
								<svg viewBox="0 0 64 26" class="h-6 w-16 shrink-0 opacity-85" aria-hidden="true">
									<path d="M 2 20 Q 16 2, 32 14 T 62 6" fill="none" stroke="#10b981" stroke-width="2.2" stroke-linecap="round" />
									<circle cx="18" cy="10" r="2.2" fill="#34d399" />
									<circle cx="46" cy="14" r="2.2" fill="#34d399" />
								</svg>
							{:else if p.kind === 'pwm'}
								<svg viewBox="0 0 64 26" class="h-6 w-16 shrink-0 opacity-85" aria-hidden="true">
									<path d="M 2 20 L 2 6 L 14 6 L 14 20 L 24 20 L 24 6 L 44 6 L 44 20 L 52 20 L 52 6 L 62 6" fill="none" stroke="#fb7185" stroke-width="2.2" stroke-linejoin="round" />
								</svg>
							{:else if p.kind === 'i2c'}
								<svg viewBox="0 0 64 26" class="h-6 w-16 shrink-0 opacity-85" aria-hidden="true">
									<line x1="4" y1="8" x2="60" y2="8" stroke="#38bdf8" stroke-width="2" />
									<line x1="4" y1="18" x2="60" y2="18" stroke="#facc15" stroke-width="2" />
									<circle cx="24" cy="8" r="2.8" fill="#38bdf8" />
									<circle cx="46" cy="18" r="2.8" fill="#facc15" />
								</svg>
							{/if}
						</div>
						<!-- Plain-English explanation -->
						<p class="text-xs leading-relaxed text-muted-foreground">
							{p.explain}
						</p>
					</div>
					<!-- Sample uses pills -->
					<div class="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
						<span class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
							Try building:
						</span>
						{#each p.examples as ex}
							<span
								class="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-foreground/90"
							>
								{ex}
							</span>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	</details>
	<details class="space-y-3 rounded-xl border p-4 text-sm">
		<summary class="cursor-pointer font-semibold">Recover firmware on a physical Feather</summary>
		<p>{rpDetails.recovery.detail}</p>
		<ol class="list-decimal space-y-2 pl-5">
			<li>Connect the Feather to a computer with a USB data cable.</li>
			<li>Hold BOOTSEL, press and release RESET, then release BOOTSEL. Look for the RP2350 drive.</li>
			<li>Copy a compatible Feather RP2350 <code>.uf2</code> file to the drive. This replaces the installed program. After a successful update the board restarts.</li>
		</ol>
		<p>In Ziggolo, BOOTSEL and RESET only simulate this mode. No drive appears on your computer.</p>
		<a class="underline" href={datasheet + '#page=365'} target="_blank" rel="noreferrer">Datasheet §5.5 · USB mass storage</a>
	</details>
</div>
