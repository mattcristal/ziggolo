<script lang="ts">
	import GlossaryTerm from '$lib/components/GlossaryTerm.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';

	import HeartPulseIcon from '@lucide/svelte/icons/heart-pulse';
	import PaletteIcon from '@lucide/svelte/icons/palette';
	import RainbowIcon from '@lucide/svelte/icons/rainbow';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';
	import BlocksIcon from '@lucide/svelte/icons/blocks';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import LightbulbIcon from '@lucide/svelte/icons/lightbulb';

	const STATUS_COLORS = [
		{
			label: 'Comfy Room',
			rgb: 'RGB(16, 214, 148)',
			hex: '#10d694',
			meaning: 'Nice temp & good desk light'
		},
		{
			label: 'Dark Room',
			rgb: 'RGB(108, 99, 255)',
			hex: '#6c63ff',
			meaning: 'Lux dropped below dark trigger'
		},
		{
			label: 'Too Warm!',
			rgb: 'RGB(255, 68, 68)',
			hex: '#ff4444',
			meaning: 'Temperature hit warn limit'
		},
		{
			label: 'UF2 Bootloader',
			rgb: 'RGB(0, 140, 255)',
			hex: '#008cff',
			meaning: 'Ready for drag-and-drop .uf2'
		}
	] as const;

	const PROJECTS = [
		'Cozy mood lamp',
		'Pomodoro study timer',
		'Weather color orb',
		'Secret Morse-code blinker',
		'Rainbow LED light strip'
	];
</script>

<div class="flex flex-col gap-5">
	<!-- 1. HERO BANNER + ILLUSTRATED COMPARISON OF LED VS NEOPIXEL -->
	<div
		class="relative overflow-hidden rounded-2xl border border-rose-500/30 bg-gradient-to-br from-rose-500/10 via-card to-purple-500/10 p-5"
	>
		<div class="grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
			<div class="space-y-3">
				<div
					class="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800 dark:text-rose-300"
				>
					<SparklesIcon class="size-3.5" />
					<span>Built-In Glow &amp; Status Lights</span>
				</div>

				<h3 class="text-base font-bold tracking-tight text-foreground sm:text-lg">
					Two Tiny Lights That Show What Your Code Is Thinking!
				</h3>

				<p class="text-sm leading-relaxed text-muted-foreground">
					When your board is running on its own without a screen, built-in lights act like
					<strong class="font-semibold text-foreground">glowing emoji faces</strong>! The Feather RP2350
					gives you a simple <strong class="font-semibold text-foreground">Red Blinking LED</strong>
					(GPIO 7) and a color-changing <strong class="font-semibold text-foreground">RGB <GlossaryTerm term="neopixel" label="NeoPixel" /></strong>
					(GPIO 21) that can shine in <strong class="font-semibold text-foreground">16.7 million colors</strong>!
				</p>

				<div class="flex flex-wrap gap-2 pt-1">
					<Badge variant="outline" class="gap-1 border-rose-500/35 bg-rose-500/10 text-[11px] text-rose-700 dark:text-rose-300">
						<HeartPulseIcon class="size-3" />
						<span>GP7 · Heartbeat LED</span>
					</Badge>
					<Badge variant="outline" class="gap-1 border-purple-500/35 bg-purple-500/10 text-[11px] text-purple-700 dark:text-purple-300">
						<RainbowIcon class="size-3" />
						<span>GP21 · 24-bit WS2812B</span>
					</Badge>
				</div>
			</div>

			<!-- Illustrated Red LED vs NeoPixel WS2812B Diagram -->
			<div class="rounded-xl border border-border/80 bg-zinc-950/95 p-3 shadow-inner">
				<svg
					viewBox="0 0 330 170"
					class="block h-auto w-full select-none"
					role="img"
					aria-label="Illustration comparing the simple ON/OFF Red LED on GPIO 7 with the 3-color RGB NeoPixel chip on GPIO 21"
				>
					<!-- Left Card: Simple Red LED -->
					<rect x="10" y="14" width="136" height="142" rx="12" fill="#1e293b" stroke="#fb7185" stroke-width="1.3" />
					<text x="78" y="34" text-anchor="middle" fill="#fecdd3" font-size="9.5" font-weight="800" font-family="var(--font-mono)">GPIO 7 · RED LED</text>
					<!-- Glow -->
					<circle cx="78" cy="76" r="24" fill="#fb7185" fill-opacity="0.22" />
					<circle cx="78" cy="76" r="13" fill="#f43f5e" stroke="#fda4af" stroke-width="1.4" />
					<circle cx="74" cy="72" r="3.5" fill="#fff1f2" opacity="0.7" />
					<text x="78" y="118" text-anchor="middle" fill="#e2e8f0" font-size="9" font-weight="700" font-family="var(--font-sans)">1 = ON · 0 = OFF</text>
					<text x="78" y="133" text-anchor="middle" fill="#94a3b8" font-size="7.5" font-family="var(--font-sans)">Like a tiny light switch</text>
					<text x="78" y="146" text-anchor="middle" fill="#fda4af" font-size="7" font-family="var(--font-mono)">3.3 V / 0 V</text>

					<!-- Right Card: Smart RGB NeoPixel -->
					<rect x="160" y="14" width="160" height="142" rx="12" fill="#1e293b" stroke="#c084fc" stroke-width="1.3" />
					<text x="240" y="34" text-anchor="middle" fill="#f3e8ff" font-size="9.5" font-weight="800" font-family="var(--font-mono)">GPIO 21 · NEOPIXEL</text>

					<!-- NeoPixel white square package with 3 mini R/G/B LEDs + tiny brain -->
					<rect x="206" y="48" width="68" height="54" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.4" />
					<circle cx="240" cy="75" r="21" fill="#0f172a" />
					<!-- 3 mini RGB emitters inside -->
					<circle cx="231" cy="69" r="5.5" fill="#ef4444" />
					<circle cx="249" cy="69" r="5.5" fill="#10d694" />
					<circle cx="240" cy="83" r="5.5" fill="#3b82f6" />
					<!-- Tiny controller dot -->
					<rect x="237.5" y="72.5" width="5" height="5" rx="1" fill="#facc15" />

					<text x="240" y="118" text-anchor="middle" fill="#e2e8f0" font-size="9" font-weight="700" font-family="var(--font-sans)">Mixes R + G + B</text>
					<text x="240" y="133" text-anchor="middle" fill="#94a3b8" font-size="7.5" font-family="var(--font-sans)">3 mini bulbs + tiny brain!</text>
					<text x="240" y="146" text-anchor="middle" fill="#d8b4fe" font-size="7" font-family="var(--font-mono)">16.7 million colors</text>
				</svg>
			</div>
		</div>
	</div>

	<!-- 2. SIDE-BY-SIDE DEEP DIVE CARDS -->
	<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
		<div class="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-4">
			<div class="flex items-center gap-2.5">
				<span class="flex size-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/15 text-rose-700 dark:text-rose-300">
					<HeartPulseIcon class="size-5" />
				</span>
				<div>
					<h4 class="text-sm font-bold text-foreground">Red LED (GPIO 7) — The Heartbeat</h4>
					<div class="text-xs font-medium text-muted-foreground">Instant proof your loop is alive</div>
				</div>
			</div>
			<p class="text-xs leading-relaxed text-muted-foreground">
				Every time the Feather reads your sensors, it flips <code class="font-mono font-semibold text-foreground">GP7</code>
				like a heartbeat. If the red dot stops blinking, you know right away that your code paused or got stuck—even without a computer!
			</p>
			<div class="flex flex-wrap gap-1.5 pt-1">
				<Badge variant="outline" class="font-mono text-[10px]">Digital Push-Pull</Badge>
				<Badge variant="outline" class="font-mono text-[10px]">Built-in resistor</Badge>
			</div>
		</div>

		<div class="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-4">
			<div class="flex items-center gap-2.5">
				<span class="flex size-10 shrink-0 items-center justify-center rounded-xl border border-purple-500/35 bg-purple-500/15 text-purple-700 dark:text-purple-300">
					<PaletteIcon class="size-5" />
				</span>
				<div>
					<h4 class="text-sm font-bold text-foreground">NeoPixel (GPIO 21) — Color Mixer</h4>
					<div class="text-xs font-medium text-muted-foreground">Driven by RP2350's PIO mini-helpers</div>
				</div>
			</div>
			<p class="text-xs leading-relaxed text-muted-foreground">
				Send three numbers from <strong class="font-semibold text-foreground">0 to 255</strong> for
				Red, Green, and Blue down a single super-fast wire (<code class="font-mono">800 kHz</code>).
				RP2350's <strong class="font-semibold text-foreground">PIO state machine</strong> handles the lightning-fast timing automatically!
			</p>
			<div class="flex flex-wrap gap-1.5 pt-1">
				<Badge variant="outline" class="gap-1 font-mono text-[10px]">
					<BlocksIcon class="size-3" />
					<span>Zero CPU jitter</span>
				</Badge>
				<Badge variant="outline" class="gap-1 font-mono text-[10px]">
					<LightbulbIcon class="size-3" />
					<span>Tip: 20% brightness saves eyes!</span>
				</Badge>
			</div>
		</div>
	</div>

	<!-- 3. ZIGGOLO'S LIVE COLOR LANGUAGE -->
	<div class="rounded-2xl border border-border bg-muted/25 p-4">
		<h3 class="mb-3 text-sm font-bold tracking-tight text-foreground">
			What Do the NeoPixel Colors Mean in Ziggolo?
		</h3>
		<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
			{#each STATUS_COLORS as c}
				<div class="flex items-start gap-2.5 rounded-xl border border-border bg-card p-3">
					<span
						class="mt-0.5 size-4 shrink-0 rounded-full"
						style="background-color: {c.hex}; box-shadow: 0 0 10px {c.hex}aa;"
					></span>
					<div class="min-w-0">
						<div class="text-xs font-bold text-foreground">{c.label}</div>
						<div class="font-mono text-[10px] text-muted-foreground">{c.rgb}</div>
						<div class="mt-0.5 text-[11px] leading-snug text-muted-foreground">{c.meaning}</div>
					</div>
				</div>
			{/each}
		</div>
	</div>

	<!-- 4. FUN PROJECTS STRIP -->
	<div class="flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/5 px-4 py-3 text-xs">
		<ZapIcon class="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
		<span class="font-semibold text-foreground">Fun things to build:</span>
		{#each PROJECTS as proj}
			<span class="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-foreground">
				{proj}
			</span>
		{/each}
	</div>
</div>
