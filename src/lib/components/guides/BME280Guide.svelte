<script lang="ts">
	import GlossaryTerm from '$lib/components/GlossaryTerm.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';

	import ThermometerIcon from '@lucide/svelte/icons/thermometer';
	import DropletsIcon from '@lucide/svelte/icons/droplets';
	import GaugeIcon from '@lucide/svelte/icons/gauge';
	import CloudSunIcon from '@lucide/svelte/icons/cloud-sun';
	import MountainIcon from '@lucide/svelte/icons/mountain';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';
	import LayersIcon from '@lucide/svelte/icons/layers';
	import ActivityIcon from '@lucide/svelte/icons/activity';

	const THREE_SENSORS = [
		{
			kind: 'temp',
			name: 'Thermometer',
			range: '-40 to +85 °C',
			nickname: 'Heat & Cold Feeler',
			explain:
				'Feels how warm or chilly the air is down to 0.01 °C—from a freezing snowstorm to warm espresso steam!',
			uses: ['Smart desk fan', 'Pet terrarium guard', 'Overheat alarm'],
			iconClass: 'border-rose-500/35 bg-rose-500/15 text-rose-700 dark:text-rose-300',
			badgeClass: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
		},
		{
			kind: 'hum',
			name: 'Hygrometer',
			range: '0 to 100 %RH',
			nickname: 'Invisible Water Meter',
			explain:
				'Measures how much invisible moisture is floating in the air—spotting dry winter rooms or steamy bathrooms.',
			uses: ['Greenhouse mister', 'Dew-point mold alert', 'Comfort score'],
			iconClass: 'border-sky-500/35 bg-sky-500/15 text-sky-700 dark:text-sky-300',
			badgeClass: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300'
		},
		{
			kind: 'press',
			name: 'Barometer',
			range: '300 to 1100 hPa',
			nickname: 'Sky Weight & Height Sensor',
			explain:
				'Feels the weight of the air pressing down! Air pressure drops before storms arrive—and even changes when you climb one flight of stairs!',
			uses: ['Storm predictor', 'Model-rocket altimeter', 'Drone height hold'],
			iconClass: 'border-purple-500/35 bg-purple-500/15 text-purple-700 dark:text-purple-300',
			badgeClass: 'border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300'
		}
	] as const;
</script>

<div class="flex flex-col gap-5">
	<!-- 1. HERO BANNER + CUTAWAY SILVER CAN ILLUSTRATION -->
	<div
		class="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-card to-sky-500/10 p-5"
	>
		<div class="grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.95fr)]">
			<div class="space-y-3">
				<div
					class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300"
				>
					<CloudSunIcon class="size-3.5" />
					<span>3-in-1 Pocket Weather Station</span>
				</div>

				<h3 class="text-base font-bold tracking-tight text-foreground sm:text-lg">
					What Is Hiding Under That Tiny Silver Lid?
				</h3>

				<p class="text-sm leading-relaxed text-muted-foreground">
					Look closely at the <strong class="font-semibold text-foreground"><GlossaryTerm term="bme280" label="BME280" /></strong> and you will
					spot a tiny silver square with a <strong class="font-semibold text-foreground">microscopic pinhole</strong>.
					Air sneaks through that hole onto three super-tiny silicon sensors (<strong class="font-semibold text-foreground">MEMS</strong>)
					that feel temperature, humidity, and air pressure all at once!
				</p>

				<div class="flex flex-wrap gap-2 pt-1">
					<Badge
						variant="outline"
						class="gap-1 border-emerald-500/35 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300"
					>
						<MountainIcon class="size-3" />
						<span>Detects ~8 cm height changes!</span>
					</Badge>
					<Badge
						variant="outline"
						class="gap-1 border-sky-500/35 bg-sky-500/10 text-[11px] text-sky-700 dark:text-sky-300"
					>
						<ShieldCheckIcon class="size-3" />
						<span>Secret Chip ID: 0x60</span>
					</Badge>
				</div>
			</div>

			<!-- Illustrated Cutaway of BME280 Metal Can -->
			<div class="rounded-xl border border-border/80 bg-zinc-950/95 p-3 shadow-inner">
				<svg
					viewBox="0 0 320 180"
					class="block h-auto w-full select-none"
					role="img"
					aria-label="Cutaway illustration of the tiny silver BME280 sensor showing air entering its pinhole to reach temperature, humidity, and pressure elements"
				>
					<!-- Incoming air swirls -->
					<path d="M 18 46 Q 48 36, 68 54" stroke="#38bdf8" stroke-width="2" fill="none" stroke-linecap="round" stroke-dasharray="4 3" />
					<path d="M 16 66 Q 44 62, 66 64" stroke="#6ee7b7" stroke-width="2" fill="none" stroke-linecap="round" stroke-dasharray="4 3" />
					<text x="36" y="32" text-anchor="middle" fill="#bae6fd" font-size="8.5" font-weight="700" font-family="var(--font-sans)">Air enters</text>
					<text x="36" y="84" text-anchor="middle" fill="#94a3b8" font-size="7.5" font-family="var(--font-sans)">tiny hole</text>

					<!-- Silver Metal Lid Housing -->
					<rect x="74" y="24" width="172" height="132" rx="14" fill="#1e293b" stroke="#94a3b8" stroke-width="2" />
					<rect x="82" y="32" width="156" height="116" rx="10" fill="#0f172a" stroke="#334155" stroke-width="1" />

					<!-- Breathing Pinhole -->
					<circle cx="96" cy="54" r="7" fill="#020617" stroke="#38bdf8" stroke-width="1.5" />
					<circle cx="96" cy="54" r="2.5" fill="#38bdf8" />

					<text x="172" y="50" text-anchor="middle" fill="#e2e8f0" font-size="10.5" font-weight="800" font-family="var(--font-mono)">BOSCH BME280</text>
					<text x="172" y="62" text-anchor="middle" fill="#94a3b8" font-size="7.5" font-family="var(--font-mono)">3 MEMS Sensors Inside</text>

					<!-- Three Internal Mini-Sensors -->
					<rect x="92" y="74" width="44" height="62" rx="7" fill="#4c0519" fill-opacity="0.65" stroke="#fb7185" stroke-width="1.2" />
					<text x="114" y="96" text-anchor="middle" fill="#fecdd3" font-size="10" font-weight="800" font-family="var(--font-mono)">°C</text>
					<text x="114" y="112" text-anchor="middle" fill="#fda4af" font-size="7.5" font-weight="600" font-family="var(--font-sans)">Temp</text>
					<text x="114" y="125" text-anchor="middle" fill="#fda4af" font-size="7" font-family="var(--font-mono)">20-bit</text>

					<rect x="142" y="74" width="44" height="62" rx="7" fill="#0c4a6e" fill-opacity="0.65" stroke="#38bdf8" stroke-width="1.2" />
					<text x="164" y="96" text-anchor="middle" fill="#bae6fd" font-size="10" font-weight="800" font-family="var(--font-mono)">%RH</text>
					<text x="164" y="112" text-anchor="middle" fill="#7dd3fc" font-size="7.5" font-weight="600" font-family="var(--font-sans)">Humid</text>
					<text x="164" y="125" text-anchor="middle" fill="#7dd3fc" font-size="7" font-family="var(--font-mono)">16-bit</text>

					<rect x="192" y="74" width="44" height="62" rx="7" fill="#3b0764" fill-opacity="0.65" stroke="#c084fc" stroke-width="1.2" />
					<text x="214" y="96" text-anchor="middle" fill="#f3e8ff" font-size="9.5" font-weight="800" font-family="var(--font-mono)">hPa</text>
					<text x="214" y="112" text-anchor="middle" fill="#d8b4fe" font-size="7.5" font-weight="600" font-family="var(--font-sans)">Press</text>
					<text x="214" y="125" text-anchor="middle" fill="#d8b4fe" font-size="7" font-family="var(--font-mono)">20-bit</text>

					<!-- Outgoing I2C 8-byte burst -->
					<line x1="246" y1="90" x2="270" y2="90" stroke="#10b981" stroke-width="2.2" stroke-dasharray="4 2.5" />
					<polygon points="270,86 278,90 270,94" fill="#10b981" />
					<rect x="278" y="64" width="36" height="52" rx="8" fill="#064e3b" fill-opacity="0.6" stroke="#10b981" stroke-width="1.2" />
					<text x="296" y="84" text-anchor="middle" fill="#a7f3d0" font-size="8" font-weight="800" font-family="var(--font-mono)">0x76</text>
					<text x="296" y="98" text-anchor="middle" fill="#6ee7b7" font-size="7.5" font-family="var(--font-mono)">8 B</text>
					<text x="296" y="109" text-anchor="middle" fill="#6ee7b7" font-size="6.5" font-family="var(--font-sans)">burst</text>
				</svg>
			</div>
		</div>
	</div>

	<!-- 2. THE THREE SENSORS INSIDE (PLAIN ENGLISH + SAMPLE USES) -->
	<div class="grid grid-cols-1 gap-3 md:grid-cols-3">
		{#each THREE_SENSORS as s (s.kind)}
			<div class="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4">
				<div class="space-y-2.5">
					<div class="flex items-center gap-2.5">
						<span class="flex size-10 shrink-0 items-center justify-center rounded-xl border {s.iconClass}">
							{#if s.kind === 'temp'}
								<ThermometerIcon class="size-5" />
							{:else if s.kind === 'hum'}
								<DropletsIcon class="size-5" />
							{:else}
								<GaugeIcon class="size-5" />
							{/if}
						</span>
						<div>
							<h4 class="text-sm font-bold text-foreground">{s.name}</h4>
							<Badge variant="outline" class="mt-0.5 h-4.5 px-1.5 font-mono text-[10px] {s.badgeClass}">
								{s.range}
							</Badge>
						</div>
					</div>
					<div class="text-xs font-semibold text-foreground/85">{s.nickname}</div>
					<p class="text-xs leading-relaxed text-muted-foreground">{s.explain}</p>
				</div>

				<div class="flex flex-wrap gap-1.5 border-t border-border/60 pt-2.5">
					{#each s.uses as use}
						<span class="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-foreground/90">
							{use}
						</span>
					{/each}
				</div>
			</div>
		{/each}
	</div>

	<!-- 3. SMART TRICKS BUILT RIGHT INTO THE CHIP -->
	<div class="rounded-2xl border border-border bg-muted/25 p-4">
		<h3 class="mb-3 text-sm font-bold tracking-tight text-foreground">
			3 Clever Tricks Built Right Inside BME280
		</h3>
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
			<div class="flex flex-col gap-1.5 rounded-xl border border-border bg-card p-3.5">
				<div class="flex items-center gap-2">
					<ShieldCheckIcon class="size-4 text-emerald-600 dark:text-emerald-400" />
					<span class="text-xs font-bold text-foreground">Secret ID Badge (0x60)</span>
				</div>
				<p class="text-xs leading-relaxed text-muted-foreground">
					Ask register <code class="font-mono font-semibold text-foreground">0xD0</code> and it replies
					<code class="font-mono font-semibold text-foreground">0x60</code>—proving it is a real BME280 (not a BMP280, which lacks humidity!).
				</p>
			</div>

			<div class="flex flex-col gap-1.5 rounded-xl border border-border bg-card p-3.5">
				<div class="flex items-center gap-2">
					<LayersIcon class="size-4 text-sky-600 dark:text-sky-400" />
					<span class="text-xs font-bold text-foreground">All-in-One 8-Byte Gulp</span>
				</div>
				<p class="text-xs leading-relaxed text-muted-foreground">
					Reads Pressure, Temp, and Humidity together in one quick 8-byte burst (<code class="font-mono text-foreground">0xF7..0xFE</code>) so all three match the exact same moment.
				</p>
			</div>

			<div class="flex flex-col gap-1.5 rounded-xl border border-border bg-card p-3.5">
				<div class="flex items-center gap-2">
					<ActivityIcon class="size-4 text-purple-600 dark:text-purple-400" />
					<span class="text-xs font-bold text-foreground">Built-In Gust Filter</span>
				</div>
				<p class="text-xs leading-relaxed text-muted-foreground">
					Its on-chip <strong class="font-semibold text-foreground">IIR filter</strong> smooths out sudden door slams or windy gusts before the numbers ever reach your code!
				</p>
			</div>
		</div>
	</div>

	<!-- Bonus Derived Metrics Pill Strip -->
	<div class="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-xs">
		<SparklesIcon class="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
		<span class="font-semibold text-foreground">Calculated measurements</span>
		<span class="text-muted-foreground">Combine T + RH + Pressure to calculate</span>
		<Badge variant="outline" class="bg-card text-[11px]">Dew Point</Badge>
		<Badge variant="outline" class="bg-card text-[11px]">Room Comfort Score</Badge>
		<Badge variant="outline" class="bg-card text-[11px]">Estimated Altitude</Badge>
	</div>
</div>
