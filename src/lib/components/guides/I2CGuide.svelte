<script lang="ts">
	import GlossaryTerm from '$lib/components/GlossaryTerm.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';

	import CableIcon from '@lucide/svelte/icons/cable';
	import PlugIcon from '@lucide/svelte/icons/plug';
	import CheckIcon from '@lucide/svelte/icons/check';
	import XIcon from '@lucide/svelte/icons/x';
	import SearchIcon from '@lucide/svelte/icons/search';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';
	import ZapIcon from '@lucide/svelte/icons/zap';

	const WIRES = [
		{
			pin: 'Pin 1',
			color: 'Black',
			signal: 'GND',
			role: 'Zero-volt return path so electricity completes a full loop.',
			dotClass: 'bg-zinc-800 border-zinc-500',
			cardClass: 'border-zinc-500/35'
		},
		{
			pin: 'Pin 2',
			color: 'Red',
			signal: '3.3 V Power',
			role: 'Safe 3.3 V energy supplied by the Feather to power every sensor.',
			dotClass: 'bg-red-500 border-red-300',
			cardClass: 'border-red-500/35'
		},
		{
			pin: 'Pin 3',
			color: 'Blue',
			signal: 'SDA (GP2)',
			role: 'The Data wire—carries all the 1s, 0s, and sensor readings!',
			dotClass: 'bg-blue-500 border-blue-300',
			cardClass: 'border-blue-500/35'
		},
		{
			pin: 'Pin 4',
			color: 'Yellow',
			signal: 'SCL (GP3)',
			role: 'The Clock beat—ticks steadily so every chip listens in rhythm.',
			dotClass: 'bg-yellow-400 border-yellow-200',
			cardClass: 'border-yellow-500/35'
		}
	] as const;
</script>

<div class="flex flex-col gap-5">
	<!-- 1. HERO BANNER + NEIGHBORHOOD STREET ILLUSTRATION -->
	<div
		class="relative overflow-hidden rounded-2xl border border-sky-500/30 bg-gradient-to-br from-sky-500/10 via-card to-amber-500/10 p-5"
	>
		<div class="grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
			<div class="space-y-3">
				<div
					class="inline-flex items-center gap-1.5 rounded-full border border-sky-500/35 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800 dark:text-sky-300"
				>
					<CableIcon class="size-3.5" />
					<span>Snap-Together Sensor Street</span>
				</div>

				<h3 class="text-base font-bold tracking-tight text-foreground sm:text-lg">
					What Are I2C and STEMMA QT?
				</h3>

				<p class="text-sm leading-relaxed text-muted-foreground">
					Imagine connecting 10 sensors without a giant rat's nest of wires!
					<strong class="font-semibold text-foreground"><GlossaryTerm term="i2c" label="I2C" /></strong> ("eye-squared-see") puts every
					sensor on <strong class="font-semibold text-foreground">one shared 2-wire street</strong>.
					Each chip has its own house number (like <code class="font-mono text-foreground">0x23</code> or
					<code class="font-mono text-foreground">0x76</code>) and only answers when its number is called!
				</p>

				<div class="flex flex-wrap gap-2 pt-1">
					<Badge variant="outline" class="gap-1 border-sky-500/35 bg-sky-500/10 text-[11px] text-sky-700 dark:text-sky-300">
						<PlugIcon class="size-3" />
						<span>Zero soldering needed</span>
					</Badge>
					<Badge variant="outline" class="gap-1 border-emerald-500/35 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300">
						<SparklesIcon class="size-3" />
						<span>Up to 112 devices on 2 wires</span>
					</Badge>
				</div>
			</div>

			<!-- Illustrated I2C Daisy-Chain Street Diagram -->
			<div class="rounded-xl border border-border/80 bg-zinc-950/95 p-3 shadow-inner">
				<svg
					viewBox="0 0 340 175"
					class="block h-auto w-full select-none"
					role="img"
					aria-label="Illustration of Feather RP2350 talking over shared Blue SDA and Yellow SCL wires to BH1750 at address 0x23 and BME280 at address 0x76"
				>
					<!-- Shared Bus Wires (SDA Blue, SCL Yellow) -->
					<line x1="92" y1="88" x2="296" y2="88" stroke="#3b82f6" stroke-width="3" />
					<line x1="92" y1="100" x2="296" y2="100" stroke="#eab308" stroke-width="3" />
					<text x="194" y="81" text-anchor="middle" fill="#60a5fa" font-size="7.5" font-weight="700" font-family="var(--font-mono)">SDA (Data)</text>
					<text x="194" y="114" text-anchor="middle" fill="#fde047" font-size="7.5" font-weight="700" font-family="var(--font-mono)">SCL (Clock)</text>

					<!-- Feather Controller -->
					<rect x="10" y="54" width="84" height="72" rx="10" fill="#1e293b" stroke="#f59e0b" stroke-width="1.6" />
					<text x="52" y="79" text-anchor="middle" fill="#fde68a" font-size="9.5" font-weight="800" font-family="var(--font-mono)">RP2350</text>
					<text x="52" y="94" text-anchor="middle" fill="#cbd5e1" font-size="8" font-family="var(--font-sans)">Bus Boss</text>
					<text x="52" y="109" text-anchor="middle" fill="#94a3b8" font-size="7" font-family="var(--font-mono)">100 kHz</text>

					<!-- Speech bubble from RP2350 -->
					<rect x="20" y="12" width="126" height="28" rx="8" fill="#451a03" fill-opacity="0.85" stroke="#f59e0b" stroke-width="1.1" />
					<text x="83" y="29" text-anchor="middle" fill="#fef3c7" font-size="8.5" font-weight="700" font-family="var(--font-sans)">"Hey 0x23! How bright?"</text>

					<!-- Tap lines to BH1750 -->
					<line x1="166" y1="88" x2="166" y2="128" stroke="#3b82f6" stroke-width="2" />
					<line x1="176" y1="100" x2="176" y2="128" stroke="#eab308" stroke-width="2" />
					<circle cx="166" cy="88" r="3" fill="#3b82f6" />
					<circle cx="176" cy="100" r="3" fill="#eab308" />

					<rect x="130" y="128" width="82" height="40" rx="8" fill="#0c4a6e" fill-opacity="0.7" stroke="#38bdf8" stroke-width="1.4" />
					<text x="171" y="145" text-anchor="middle" fill="#e0f2fe" font-size="8.5" font-weight="700" font-family="var(--font-mono)">BH1750 · 0x23</text>
					<text x="171" y="159" text-anchor="middle" fill="#6ee7b7" font-size="7.5" font-weight="700" font-family="var(--font-sans)">ACK! "640 lx!"</text>

					<!-- Tap lines to BME280 -->
					<line x1="274" y1="88" x2="274" y2="128" stroke="#3b82f6" stroke-width="2" />
					<line x1="284" y1="100" x2="284" y2="128" stroke="#eab308" stroke-width="2" />
					<circle cx="274" cy="88" r="3" fill="#3b82f6" />
					<circle cx="284" cy="100" r="3" fill="#eab308" />

					<rect x="238" y="128" width="90" height="40" rx="8" fill="#1e293b" stroke="#64748b" stroke-width="1.2" />
					<text x="283" y="145" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-weight="700" font-family="var(--font-mono)">BME280 · 0x76</text>
					<text x="283" y="159" text-anchor="middle" fill="#94a3b8" font-size="7.5" font-family="var(--font-sans)">Waiting quietly...</text>
				</svg>
			</div>
		</div>
	</div>

	<!-- 2. MEET THE 4 COLOR-CODED STEMMA QT WIRES -->
	<div class="space-y-2.5">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<div>
				<h3 class="text-sm font-bold tracking-tight text-foreground sm:text-base">
					The 4 Color-Coded Wires (ADA-4210 STEMMA QT Cable)
				</h3>
				<p class="text-xs text-muted-foreground">
					The plugs are keyed so you can never plug them in backwards—and every color has one job:
				</p>
			</div>
			<Badge variant="outline" class="font-mono text-[10px]">JST-SH 4-Pin</Badge>
		</div>

		<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
			{#each WIRES as w (w.pin)}
				<div class="flex flex-col gap-2 rounded-xl border bg-card p-3.5 {w.cardClass}">
					<div class="flex items-center justify-between">
						<span class="font-mono text-[10px] font-semibold uppercase text-muted-foreground">{w.pin}</span>
						<span class="size-3.5 rounded-full border-2 shadow-xs {w.dotClass}"></span>
					</div>
					<div>
						<div class="text-xs font-bold text-foreground">{w.color} · {w.signal}</div>
					</div>
					<p class="text-xs leading-snug text-muted-foreground">{w.role}</p>
				</div>
			{/each}
		</div>
	</div>

	<!-- 3. ACK VS NACK + BUS SCANNER SUPERPOWER -->
	<div class="grid grid-cols-1 gap-3 md:grid-cols-3">
		<div class="flex flex-col gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
			<div class="flex items-center gap-2">
				<span class="flex size-8 items-center justify-center rounded-lg border border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
					<CheckIcon class="size-4" />
				</span>
				<div>
					<h4 class="text-sm font-bold text-foreground">ACK = High-Five!</h4>
					<div class="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">Message received</div>
				</div>
			</div>
			<p class="text-xs leading-relaxed text-muted-foreground">
				After every byte, the sensor briefly taps the wire low to say
				<strong class="font-semibold text-foreground">"Got it!"</strong>—so the RP2350 knows the chip is awake and listening.
			</p>
		</div>

		<div class="flex flex-col gap-2 rounded-xl border border-rose-500/30 bg-rose-500/5 p-4">
			<div class="flex items-center gap-2">
				<span class="flex size-8 items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/15 text-rose-700 dark:text-rose-300">
					<XIcon class="size-4" />
				</span>
				<div>
					<h4 class="text-sm font-bold text-foreground">NACK = Nobody Home!</h4>
					<div class="text-[11px] font-medium text-rose-700 dark:text-rose-400">Time to check wires</div>
				</div>
			</div>
			<p class="text-xs leading-relaxed text-muted-foreground">
				No reply means a <strong class="font-semibold text-foreground">cable is unplugged</strong>, power is off,
				or the sensor's address jumper (<code class="font-mono">0x23</code> vs <code class="font-mono">0x5C</code>) does not match!
			</p>
		</div>

		<div class="flex flex-col gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
			<div class="flex items-center gap-2">
				<span class="flex size-8 items-center justify-center rounded-lg border border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300">
					<SearchIcon class="size-4" />
				</span>
				<div>
					<h4 class="text-sm font-bold text-foreground">Pro Trick: Bus Scanner</h4>
					<div class="text-[11px] font-medium text-amber-700 dark:text-amber-400">Always scan first!</div>
				</div>
			</div>
			<p class="text-xs leading-relaxed text-muted-foreground">
				Knock on every house number from <code class="font-mono">0x08</code> to <code class="font-mono">0x77</code>
				to list every connected chip in one second—plus built-in <strong class="font-semibold text-foreground">10 kΩ pull-ups</strong> are already on the boards!
			</p>
		</div>
	</div>

	<!-- Quick Experiment Strip -->
	<div class="flex flex-wrap items-center gap-2 rounded-xl border border-sky-500/25 bg-sky-500/5 px-4 py-3 text-xs">
		<ZapIcon class="size-4 shrink-0 text-sky-600 dark:text-sky-400" />
		<span class="font-semibold text-foreground">Try it right here:</span>
		<span class="text-muted-foreground">
			Unplug Cable #1 or #2 on My Board, then watch live <strong class="text-foreground">ACK / NACK</strong> frames in <strong class="text-foreground">Messages</strong>!
		</span>
	</div>
</div>
