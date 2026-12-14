<script lang="ts">
	import GlossaryTerm from '$lib/components/GlossaryTerm.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';

	import CpuIcon from '@lucide/svelte/icons/cpu';
	import MemoryStickIcon from '@lucide/svelte/icons/memory-stick';
	import HardDriveIcon from '@lucide/svelte/icons/hard-drive';
	import BlocksIcon from '@lucide/svelte/icons/blocks';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import CableIcon from '@lucide/svelte/icons/cable';
	import RocketIcon from '@lucide/svelte/icons/rocket';
	import ArrowLeftRightIcon from '@lucide/svelte/icons/arrow-left-right';
	import GaugeIcon from '@lucide/svelte/icons/gauge';
	import ActivityIcon from '@lucide/svelte/icons/activity';
	import MonitorIcon from '@lucide/svelte/icons/monitor';
	import UsbIcon from '@lucide/svelte/icons/usb';
	import BotIcon from '@lucide/svelte/icons/bot';
	import Gamepad2Icon from '@lucide/svelte/icons/gamepad-2';
	import LightbulbIcon from '@lucide/svelte/icons/lightbulb';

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
			spec: '26+ pins',
			nickname: 'Digital On/Off Switches',
			explain:
				'General-Purpose Input/Output pins can turn parts ON (3.3 V) or OFF (0 V), or feel when someone presses a button.',
			examples: ['Blinking LEDs', 'Arcade buttons', 'Door alarms'],
			iconBg: 'border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300',
			badgeClass: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
			kind: 'gpio'
		},
		{
			name: 'I2C',
			spec: '2× buses',
			nickname: '2-Wire Sensor Party Line',
			explain:
				'Lets lots of smart sensors share just 2 wires (Data + Clock). Every sensor has its own address—just like house numbers on a street!',
			examples: ['Light sensor (BH1750)', 'Weather sensor (BME280)', 'Mini OLED screens'],
			iconBg: 'border-sky-500/35 bg-sky-500/15 text-sky-700 dark:text-sky-300',
			badgeClass: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
			kind: 'i2c'
		},
		{
			name: 'SPI',
			spec: '2× buses',
			nickname: 'Super-Fast Data Highway',
			explain:
				'Uses 4 wires to blast big chunks of data way faster than I2C—perfect when colorful screens or memory cards cannot wait.',
			examples: ['Color game displays', 'MicroSD card readers', 'Wi-Fi & radio chips'],
			iconBg: 'border-violet-500/35 bg-violet-500/15 text-violet-700 dark:text-violet-300',
			badgeClass: 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300',
			kind: 'spi'
		},
		{
			name: 'UART',
			spec: '2× serial ports',
			nickname: 'Walkie-Talkie Chat Line',
			explain:
				'Sends messages back and forth one character at a time—one wire to talk (TX) and one wire to listen (RX).',
			examples: ['GPS trackers', 'Bluetooth modules', 'Live chat with a laptop'],
			iconBg: 'border-teal-500/35 bg-teal-500/15 text-teal-700 dark:text-teal-300',
			badgeClass: 'border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300',
			kind: 'uart'
		},
		{
			name: '12-bit ADC',
			spec: '500,000 samples/sec',
			nickname: 'In-Between Value Meter',
			explain:
				'Buttons are only ON or OFF, but the real world has smooth in-betweens! ADC measures voltage from 0 to 4,095—half a million times a second.',
			examples: ['Gamepad joysticks', 'Volume knobs', 'Plant soil & sound sensors'],
			iconBg: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
			badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
			kind: 'adc'
		},
		{
			name: 'PWM',
			spec: '24 channels',
			nickname: 'Rapid-Blink Dimmer & Motor Driver',
			explain:
				'Flips a pin ON and OFF thousands of times every second. Stay ON longer for a brighter LED or a faster-spinning robot wheel!',
			examples: ['Smooth glowing LEDs', 'Robot servo arms', 'Retro chiptune buzzers'],
			iconBg: 'border-rose-500/35 bg-rose-500/15 text-rose-700 dark:text-rose-300',
			badgeClass: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
			kind: 'pwm'
		},
		{
			name: 'HSTX',
			spec: 'High-Speed Output',
			nickname: 'Turbo Video Blaster',
			explain:
				'A special express lane built into RP2350 that shoots crisp pixel signals straight to a real monitor—without slowing down the CPU!',
			examples: ['Retro pixel-art games on a monitor', 'Big live sensor dashboards over DVI'],
			iconBg: 'border-orange-500/35 bg-orange-500/15 text-orange-700 dark:text-orange-300',
			badgeClass: 'border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300',
			kind: 'hstx'
		}
	];
</script>

<div class="flex flex-col gap-5">
	<!-- ================================================================== -->
	<!-- 1. HERO VISUAL BANNER: MEET THE TINY SUPER-BRAIN                   -->
	<!-- ================================================================== -->
	<div
		class="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-card to-sky-500/10 p-5"
	>
		<div class="grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.95fr)]">
			<div class="space-y-3">
				<div class="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
					<BotIcon class="size-3.5" />
					<span>A Tiny Robot Brain on One Chip</span>
				</div>

				<h3 class="text-base font-bold tracking-tight text-foreground sm:text-lg">
					What is a Microcontroller?
				</h3>

				<p class="text-sm leading-relaxed text-muted-foreground">
					Imagine shrinking a super-fast computer down to the size of your
					<strong class="font-semibold text-foreground">fingernail</strong>! Unlike a laptop that
					waits for Windows or macOS to load, the <strong class="font-semibold text-foreground"><GlossaryTerm term="rp2350" label="RP2350" /></strong>
					wakes up in a blink and runs your code directly—talking straight to LEDs, buttons,
					motors, screens, and sensors.
				</p>

				<div class="flex flex-wrap gap-2 pt-1">
					<Badge variant="outline" class="gap-1 border-emerald-500/35 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300">
						<ZapIcon class="size-3" />
						<span>Boots in milliseconds</span>
					</Badge>
					<Badge variant="outline" class="gap-1 border-sky-500/35 bg-sky-500/10 text-[11px] text-sky-700 dark:text-sky-300">
						<Gamepad2Icon class="size-3" />
						<span>Built for real-time gadgets</span>
					</Badge>
					<Badge variant="outline" class="gap-1 border-amber-500/35 bg-amber-500/10 text-[11px] text-amber-700 dark:text-amber-300">
						<LightbulbIcon class="size-3" />
						<span>Safe 3.3 V logic</span>
					</Badge>
				</div>
			</div>

			<!-- Illustrated RP2350 Silicon Diagram -->
			<div class="rounded-xl border border-border/80 bg-zinc-950/95 p-3 shadow-inner">
				<svg
					viewBox="0 0 320 185"
					class="block h-auto w-full select-none"
					role="img"
					aria-label="Diagram of the RP2350 chip connecting two CPU cores, memory, and PIO helpers to sensors, LEDs, motors, and screens"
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
						<text x="31" y="18" text-anchor="middle" fill="#fecdd3" font-size="9" font-weight="700" font-family="var(--font-sans)">Motors</text>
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
					<text x="132.5" y="86" text-anchor="middle" fill="#fcd34d" font-size="7" font-family="var(--font-mono)">150 MHz</text>

					<rect x="164" y="61" width="47" height="32" rx="5" fill="#38bdf8" fill-opacity="0.2" stroke="#38bdf8" stroke-width="1.1" />
					<text x="187.5" y="75" text-anchor="middle" fill="#e0f2fe" font-size="8.5" font-weight="700" font-family="var(--font-mono)">CORE 1</text>
					<text x="187.5" y="86" text-anchor="middle" fill="#7dd3fc" font-size="7" font-family="var(--font-mono)">150 MHz</text>

					<!-- SRAM & PIO inside -->
					<rect x="109" y="100" width="47" height="37" rx="5" fill="#10b981" fill-opacity="0.16" stroke="#10b981" stroke-width="1" />
					<text x="132.5" y="116" text-anchor="middle" fill="#a7f3d0" font-size="8" font-weight="700" font-family="var(--font-mono)">520 KB</text>
					<text x="132.5" y="128" text-anchor="middle" fill="#6ee7b7" font-size="7" font-family="var(--font-sans)">Fast RAM</text>

					<rect x="164" y="100" width="47" height="37" rx="5" fill="#a855f7" fill-opacity="0.18" stroke="#a855f7" stroke-width="1" />
					<text x="187.5" y="116" text-anchor="middle" fill="#e9d5ff" font-size="8" font-weight="700" font-family="var(--font-mono)">12× PIO</text>
					<text x="187.5" y="128" text-anchor="middle" fill="#d8b4fe" font-size="7" font-family="var(--font-sans)">Helpers</text>
				</svg>
			</div>
		</div>
	</div>

	<!-- ================================================================== -->
	<!-- 2. FOUR BIG NUMBERS (KID-FRIENDLY ANALOGY CARDS)                   -->
	<!-- ================================================================== -->
	<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
		<div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5">
			<div class="flex items-center justify-between">
				<span class="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">CPU Cores</span>
				<span class="flex size-7 items-center justify-center rounded-lg border border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300">
					<CpuIcon class="size-4" />
				</span>
			</div>
			<div class="font-mono text-base font-bold text-foreground">Dual 150 MHz</div>
			<p class="text-xs leading-snug text-muted-foreground">
				Two brains doing <strong class="font-semibold text-foreground">150 million</strong> tiny steps every second!
			</p>
		</div>

		<div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5">
			<div class="flex items-center justify-between">
				<span class="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">On-Chip SRAM</span>
				<span class="flex size-7 items-center justify-center rounded-lg border border-sky-500/35 bg-sky-500/15 text-sky-700 dark:text-sky-300">
					<MemoryStickIcon class="size-4" />
				</span>
			</div>
			<div class="font-mono text-base font-bold text-foreground">520 KB</div>
			<p class="text-xs leading-snug text-muted-foreground">
				A super-fast <strong class="font-semibold text-foreground">scratchpad desk</strong> for live sensor numbers.
			</p>
		</div>

		<div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5">
			<div class="flex items-center justify-between">
				<span class="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">External Flash</span>
				<span class="flex size-7 items-center justify-center rounded-lg border border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
					<HardDriveIcon class="size-4" />
				</span>
			</div>
			<div class="font-mono text-base font-bold text-foreground">4–8 MB</div>
			<p class="text-xs leading-snug text-muted-foreground">
				A <strong class="font-semibold text-foreground">backpack</strong> that remembers your program even when unplugged.
			</p>
		</div>

		<div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5">
			<div class="flex items-center justify-between">
				<span class="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">PIO Blocks</span>
				<span class="flex size-7 items-center justify-center rounded-lg border border-purple-500/35 bg-purple-500/15 text-purple-700 dark:text-purple-300">
					<BlocksIcon class="size-4" />
				</span>
			</div>
			<div class="font-mono text-base font-bold text-foreground">12 Mini-Helpers</div>
			<p class="text-xs leading-snug text-muted-foreground">
				Tiny sidekicks that drive <strong class="font-semibold text-foreground">NeoPixels &amp; custom signals</strong> by themselves.
			</p>
		</div>
	</div>

	<!-- ================================================================== -->
	<!-- 3. TWO BRAINS IN ONE CHIP: ARM VS. WHAT IS RISC-V?                 -->
	<!-- ================================================================== -->
	<div class="rounded-2xl border border-border bg-muted/25 p-4 sm:p-5">
		<div class="flex flex-wrap items-center justify-between gap-2 pb-3.5">
			<div class="flex items-center gap-2.5">
				<span class="flex size-8 items-center justify-center rounded-lg border border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300">
					<SparklesIcon class="size-4" />
				</span>
				<div>
					<h3 class="text-sm font-bold tracking-tight text-foreground sm:text-base">
						Two Secret Languages Inside One Chip: ARM vs. RISC-V
					</h3>
					<p class="text-xs text-muted-foreground">
						Every CPU speaks an instruction language—RP2350 lets you pick between two!
					</p>
				</div>
			</div>
			<Badge variant="outline" class="border-amber-500/35 bg-amber-500/10 font-mono text-[10px] text-amber-700 dark:text-amber-300">
				Switchable at Boot
			</Badge>
		</div>

		<!-- Visual Switch Illustration -->
		<div class="mb-4 rounded-xl border border-border/70 bg-zinc-950/90 px-3 py-2.5">
			<svg
				viewBox="0 0 560 92"
				class="block h-auto w-full select-none"
				role="img"
				aria-label="Illustration showing RP2350 choosing between ARM Cortex-M33 cores and open-source Hazard3 RISC-V cores"
			>
				<!-- Left: ARM Box -->
				<rect x="10" y="12" width="185" height="68" rx="10" fill="#0c4a6e" fill-opacity="0.45" stroke="#38bdf8" stroke-width="1.4" />
				<text x="102" y="34" text-anchor="middle" fill="#e0f2fe" font-size="11.5" font-weight="700" font-family="var(--font-sans)">ARM Cortex-M33 (×2)</text>
				<text x="102" y="51" text-anchor="middle" fill="#7dd3fc" font-size="9.5" font-family="var(--font-sans)">Industry Pro · Fast Math</text>
				<text x="102" y="66" text-anchor="middle" fill="#94a3b8" font-size="8.5" font-family="var(--font-mono)">Same family as smartphones</text>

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
				<text x="457" y="51" text-anchor="middle" fill="#fcd34d" font-size="9.5" font-family="var(--font-sans)">Free &amp; Open-Source Blueprint</text>
				<text x="457" y="66" text-anchor="middle" fill="#94a3b8" font-size="8.5" font-family="var(--font-mono)">Pronounced "risk-five"</text>
			</svg>
		</div>

		<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
			<!-- ARM Explanation -->
			<div class="flex flex-col gap-2 rounded-xl border border-sky-500/25 bg-card p-4">
				<div class="flex items-center gap-2">
					<span class="flex size-7 items-center justify-center rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-300">
						<ShieldCheckIcon class="size-4" />
					</span>
					<h4 class="text-sm font-bold text-foreground">What is ARM Cortex-M33?</h4>
				</div>
				<p class="text-xs leading-relaxed text-muted-foreground">
					Think of <strong class="font-semibold text-foreground">ARM</strong> as the popular
					all-star engine used inside billions of phones, smartwatches, and robots. It has built-in
					superpowers for <strong class="font-semibold text-foreground">speedy decimal math</strong>
					(great for sensors &amp; audio) and locks to keep your firmware safe.
				</p>
			</div>

			<!-- RISC-V Explanation -->
			<div class="flex flex-col gap-2 rounded-xl border border-amber-500/30 bg-card p-4">
				<div class="flex items-center gap-2">
					<span class="flex size-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-300">
						<BlocksIcon class="size-4" />
					</span>
					<h4 class="text-sm font-bold text-foreground">What is RISC-V? ("risk-five")</h4>
				</div>
				<p class="text-xs leading-relaxed text-muted-foreground">
					Normally, big companies own a chip’s instruction language and charge money to use it.
					<strong class="font-semibold text-foreground">RISC-V</strong> is like
					<strong class="font-semibold text-foreground">open-source LEGO bricks for computer brains</strong>:
					anyone—students, makers, or startups—can read how it works, build their own CPU, and experiment
					for free!
				</p>
			</div>
		</div>
	</div>

	<!-- ================================================================== -->
	<!-- 4. RICH EDGE I/O PERIPHERALS — SIMPLE GUIDE + SAMPLE USES          -->
	<!-- ================================================================== -->
	<div class="space-y-3">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<div>
				<h3 class="text-sm font-bold tracking-tight text-foreground sm:text-base">
					Edge I/O Superpowers (What All Those Pins Actually Do!)
				</h3>
				<p class="text-xs text-muted-foreground">
					The metal pins around the chip are its eyes, ears, and hands. Here is each skill in plain English:
				</p>
			</div>
			<Badge variant="outline" class="font-mono text-[10px]">
				26+ Multifunction Pins
			</Badge>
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
						<div class="flex items-start justify-between gap-3">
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
	</div>

	<!-- ================================================================== -->
	<!-- 5. EASY USB UF2 FLASHING STRIP                                     -->
	<!-- ================================================================== -->
	<div class="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4">
		<div class="mb-3 flex items-center gap-2">
			<UsbIcon class="size-4 text-emerald-600 dark:text-emerald-400" />
			<h4 class="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
				Unbrickable USB-C Flashing (3 Easy Steps)
			</h4>
		</div>

		<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
			<div class="flex items-start gap-2.5 rounded-xl border border-border/70 bg-card/85 p-3">
				<span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-amber-500/20 font-mono text-xs font-bold text-amber-700 dark:text-amber-300">
					1
				</span>
				<div class="text-xs">
					<div class="font-semibold text-foreground">Hold BOOTSEL + Tap RESET</div>
					<div class="mt-0.5 text-[11px] text-muted-foreground">Wakes up the built-in boot helper</div>
				</div>
			</div>

			<div class="flex items-start gap-2.5 rounded-xl border border-border/70 bg-card/85 p-3">
				<span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 font-mono text-xs font-bold text-sky-700 dark:text-sky-300">
					2
				</span>
				<div class="text-xs">
					<div class="font-semibold text-foreground">Appears like a USB Drive</div>
					<div class="mt-0.5 text-[11px] text-muted-foreground">Shows up as <code class="font-mono">RP2350</code>—no cables or tools needed</div>
				</div>
			</div>

			<div class="flex items-start gap-2.5 rounded-xl border border-border/70 bg-card/85 p-3">
				<span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
					3
				</span>
				<div class="text-xs">
					<div class="font-semibold text-foreground">Drag &amp; Drop .uf2 File</div>
					<div class="mt-0.5 text-[11px] text-muted-foreground">Reboots right into your code—impossible to brick!</div>
				</div>
			</div>
		</div>
	</div>
</div>
