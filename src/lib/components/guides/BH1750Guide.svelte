<script lang="ts">
	import GlossaryTerm from '$lib/components/GlossaryTerm.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';

	import SunIcon from '@lucide/svelte/icons/sun';
	import CloudSunIcon from '@lucide/svelte/icons/cloud-sun';
	import LightbulbIcon from '@lucide/svelte/icons/lightbulb';
	import LampDeskIcon from '@lucide/svelte/icons/lamp-desk';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import EyeIcon from '@lucide/svelte/icons/eye';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import CableIcon from '@lucide/svelte/icons/cable';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';
	import LayersIcon from '@lucide/svelte/icons/layers';

	const LUX_LADDER = [
		{
			label: 'Moonlight',
			lux: '1 lx',
			desc: 'Almost pitch dark',
			icon: 'moon',
			tone: 'border-indigo-500/35 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
		},
		{
			label: 'Night Lamp',
			lux: '35 lx',
			desc: 'Cozy monitor glow',
			icon: 'lamp',
			tone: 'border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-300'
		},
		{
			label: 'Living Room',
			lux: '200 lx',
			desc: 'Soft indoor light',
			icon: 'bulb',
			tone: 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300'
		},
		{
			label: 'Bright Desk',
			lux: '640 lx',
			desc: 'Great for reading',
			icon: 'cloudsun',
			tone: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
		},
		{
			label: 'Direct Sun',
			lux: '18,000+ lx',
			desc: 'Squinting bright!',
			icon: 'sun',
			tone: 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
		}
	] as const;

	const PROJECTS = [
		'Automatic night-light',
		'Smart plant sun tracker',
		'Auto-dimming desk display',
		'Laser tripwire spy alarm'
	];
</script>

<div class="flex flex-col gap-5">
	<!-- 1. HERO BANNER + ILLUSTRATED DIAGRAM -->
	<div
		class="relative overflow-hidden rounded-2xl border border-yellow-500/30 bg-gradient-to-br from-yellow-500/10 via-card to-amber-500/10 p-5"
	>
		<div class="grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.95fr)]">
			<div class="space-y-3">
				<div
					class="inline-flex items-center gap-1.5 rounded-full border border-yellow-500/35 bg-yellow-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-yellow-300"
				>
					<EyeIcon class="size-3.5" />
					<span>A Tiny Digital Eye for Brightness</span>
				</div>

				<h3 class="text-base font-bold tracking-tight text-foreground sm:text-lg">
					How Does It Measure Light?
				</h3>

				<p class="text-sm leading-relaxed text-muted-foreground">
					Inside the <strong class="font-semibold text-foreground">BH1750</strong> is a tiny
					light-catching window called a <strong class="font-semibold text-foreground">photodiode</strong>.
					When light rays hit it, the chip turns them straight into a clean number called
					<strong class="font-semibold text-foreground"><GlossaryTerm term="lux" label="Lux" /> (lx)</strong>—tuned to see brightness
					almost the exact same way human eyes do!
				</p>

				<div class="flex flex-wrap gap-2 pt-1">
					<Badge
						variant="outline"
						class="gap-1 border-yellow-500/35 bg-yellow-500/10 text-[11px] text-amber-800 dark:text-yellow-300"
					>
						<SunIcon class="size-3" />
						<span>1 to 65,535 lx</span>
					</Badge>
					<Badge
						variant="outline"
						class="gap-1 border-sky-500/35 bg-sky-500/10 text-[11px] text-sky-700 dark:text-sky-300"
					>
						<SparklesIcon class="size-3" />
						<span>No messy calibration math</span>
					</Badge>
				</div>
			</div>

			<!-- Illustrated Photodiode -> Digital Lux Diagram -->
			<div class="rounded-xl border border-border/80 bg-zinc-950/95 p-3 shadow-inner">
				<svg
					viewBox="0 0 320 175"
					class="block h-auto w-full select-none"
					role="img"
					aria-label="Illustration of light rays hitting the BH1750 photodiode window and turning into a digital Lux number over I2C"
				>
					<!-- Sun emitting light rays -->
					<circle cx="44" cy="48" r="18" fill="#facc15" fill-opacity="0.22" />
					<circle cx="44" cy="48" r="11" fill="#facc15" />
					<text x="44" y="82" text-anchor="middle" fill="#fde047" font-size="9" font-weight="700" font-family="var(--font-sans)">Light Rays</text>

					<!-- Wavy rays traveling into sensor -->
					<path d="M 64 42 Q 82 32, 98 46 T 124 58" stroke="#facc15" stroke-width="2.2" fill="none" stroke-linecap="round" />
					<path d="M 62 56 Q 82 48, 98 62 T 124 72" stroke="#fde047" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.85" />
					<path d="M 60 70 Q 82 66, 98 78 T 124 86" stroke="#f59e0b" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="0.7" />

					<!-- BH1750 Chip Box -->
					<rect x="122" y="34" width="90" height="106" rx="10" fill="#1e293b" stroke="#facc15" stroke-width="1.6" />
					<text x="167" y="51" text-anchor="middle" fill="#fef08a" font-size="9.5" font-weight="800" font-family="var(--font-mono)">BH1750</text>

					<!-- Clear Photodiode Window -->
					<rect x="137" y="59" width="60" height="34" rx="6" fill="#facc15" fill-opacity="0.2" stroke="#facc15" stroke-width="1.2" />
					<rect x="147" y="67" width="40" height="18" rx="3" fill="#fde047" fill-opacity="0.65" />
					<text x="167" y="106" text-anchor="middle" fill="#cbd5e1" font-size="8" font-family="var(--font-sans)">Photodiode</text>
					<text x="167" y="119" text-anchor="middle" fill="#94a3b8" font-size="7.5" font-family="var(--font-mono)">16-bit ADC</text>
					<text x="167" y="132" text-anchor="middle" fill="#fcd34d" font-size="7.5" font-family="var(--font-mono)">raw ÷ 1.2</text>

					<!-- Output arrow to Digital Lux -->
					<line x1="212" y1="87" x2="236" y2="87" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="4 2.5" />
					<polygon points="236,83 244,87 236,91" fill="#38bdf8" />

					<!-- Digital Output Pill -->
					<rect x="246" y="54" width="66" height="66" rx="10" fill="#0c4a6e" fill-opacity="0.5" stroke="#38bdf8" stroke-width="1.4" />
					<text x="279" y="76" text-anchor="middle" fill="#bae6fd" font-size="8.5" font-weight="700" font-family="var(--font-mono)">I2C 0x23</text>
					<text x="279" y="95" text-anchor="middle" fill="#fde047" font-size="13" font-weight="800" font-family="var(--font-mono)">640 lx</text>
					<text x="279" y="110" text-anchor="middle" fill="#7dd3fc" font-size="7.5" font-family="var(--font-sans)">2 bytes</text>
				</svg>
			</div>
		</div>
	</div>

	<!-- 2. FOUR KID-FRIENDLY STAT CARDS -->
	<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
		<div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5">
			<div class="flex items-center justify-between">
				<span class="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Range</span>
				<span class="flex size-7 items-center justify-center rounded-lg border border-yellow-500/35 bg-yellow-500/15 text-amber-700 dark:text-yellow-300">
					<SunIcon class="size-4" />
				</span>
			</div>
			<div class="font-mono text-base font-bold text-foreground">1 – 65,535 lx</div>
			<p class="text-xs leading-snug text-muted-foreground">
				Works from a <strong class="font-semibold text-foreground">dim bedroom</strong> to bright summer sunshine.
			</p>
		</div>

		<div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5">
			<div class="flex items-center justify-between">
				<span class="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Sharpness</span>
				<span class="flex size-7 items-center justify-center rounded-lg border border-sky-500/35 bg-sky-500/15 text-sky-700 dark:text-sky-300">
					<EyeIcon class="size-4" />
				</span>
			</div>
			<div class="font-mono text-base font-bold text-foreground">16-bit (1 lx)</div>
			<p class="text-xs leading-snug text-muted-foreground">
				Spots tiny brightness steps and ignores <strong class="font-semibold text-foreground">lamp flicker</strong> automatically.
			</p>
		</div>

		<div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5">
			<div class="flex items-center justify-between">
				<span class="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">I2C Address</span>
				<span class="flex size-7 items-center justify-center rounded-lg border border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300">
					<LayersIcon class="size-4" />
				</span>
			</div>
			<div class="font-mono text-base font-bold text-foreground">0x23 / 0x5C</div>
			<p class="text-xs leading-snug text-muted-foreground">
				Flip the <strong class="font-semibold text-foreground">ADDR jumper</strong> to put two light sensors on one cable!
			</p>
		</div>

		<div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5">
			<div class="flex items-center justify-between">
				<span class="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Speed</span>
				<span class="flex size-7 items-center justify-center rounded-lg border border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
					<ZapIcon class="size-4" />
				</span>
			</div>
			<div class="font-mono text-base font-bold text-foreground">~120 ms</div>
			<p class="text-xs leading-snug text-muted-foreground">
				Takes about <strong class="font-semibold text-foreground">8 light readings</strong> every single second.
			</p>
		</div>
	</div>

	<!-- 3. VISUAL LUX LADDER ("WHAT DOES A LUX FEEL LIKE?") -->
	<div class="rounded-2xl border border-border bg-muted/25 p-4">
		<div class="mb-3">
			<h3 class="text-sm font-bold tracking-tight text-foreground sm:text-base">
				What Does a "Lux" Actually Look Like?
			</h3>
			<p class="text-xs text-muted-foreground">
				Lux measures how much light lands on a surface—here is a quick real-world cheat sheet:
			</p>
		</div>

		<div class="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
			{#each LUX_LADDER as step}
				<div class="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-card p-3 text-center">
					<span class="flex size-9 items-center justify-center rounded-xl border {step.tone}">
						{#if step.icon === 'moon'}
							<MoonIcon class="size-4.5" />
						{:else if step.icon === 'lamp'}
							<LampDeskIcon class="size-4.5" />
						{:else if step.icon === 'bulb'}
							<LightbulbIcon class="size-4.5" />
						{:else if step.icon === 'cloudsun'}
							<CloudSunIcon class="size-4.5" />
						{:else}
							<SunIcon class="size-4.5" />
						{/if}
					</span>
					<div class="text-xs font-bold text-foreground">{step.label}</div>
					<div class="font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">{step.lux}</div>
					<div class="text-[11px] leading-tight text-muted-foreground">{step.desc}</div>
				</div>
			{/each}
		</div>
	</div>

	<!-- 4. HOW IT CONNECTS + COOL PROJECTS -->
	<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
		<div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
			<div class="flex items-center gap-2">
				<span class="flex size-8 items-center justify-center rounded-lg border border-sky-500/35 bg-sky-500/15 text-sky-700 dark:text-sky-300">
					<CableIcon class="size-4" />
				</span>
				<h4 class="text-sm font-bold text-foreground">Two STEMMA QT Ports = Easy Daisy-Chain</h4>
			</div>
			<p class="text-xs leading-relaxed text-muted-foreground">
				The board has plug-in ports on <strong class="font-semibold text-foreground">both sides</strong>!
				Cable #1 comes in from the Feather RP2350, and Cable #2 continues straight out the other side to the
				<strong class="font-semibold text-foreground">BME280</strong>—like snapping train cars together.
			</p>
		</div>

		<div class="flex flex-col justify-between gap-2.5 rounded-xl border border-border bg-card p-4">
			<div class="space-y-1.5">
				<div class="flex items-center gap-2">
					<span class="flex size-8 items-center justify-center rounded-lg border border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300">
						<SparklesIcon class="size-4" />
					</span>
					<h4 class="text-sm font-bold text-foreground">Fun Projects You Can Build</h4>
				</div>
				<p class="text-xs text-muted-foreground">
					Just read 2 bytes and divide by <code class="font-mono font-semibold text-foreground">1.2</code> to unlock ideas like:
				</p>
			</div>
			<div class="flex flex-wrap gap-1.5">
				{#each PROJECTS as proj}
					<span class="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-[11px] font-medium text-foreground">
						{proj}
					</span>
				{/each}
			</div>
		</div>
	</div>
</div>
