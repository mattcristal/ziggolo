<script lang="ts">
	import { hstxNote } from '$lib/data/hardwareDocs';
	import GlossaryTerm from '$lib/components/GlossaryTerm.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';

	import UsbIcon from '@lucide/svelte/icons/usb';
	import MonitorIcon from '@lucide/svelte/icons/monitor';
	import BatteryChargingIcon from '@lucide/svelte/icons/battery-charging';
	import TvIcon from '@lucide/svelte/icons/tv';
	import RocketIcon from '@lucide/svelte/icons/rocket';
	import Gamepad2Icon from '@lucide/svelte/icons/gamepad-2';

	const PROJECTS = [
		'Cordless battery weather box',
		'Retro pixel game console on a TV',
		'Live room dashboard on a DVI monitor',
		'Plug-and-play USB sensor logger'
	];
</script>

<div class="flex flex-col gap-5">
	<!-- 1. HERO BANNER + TWO-EDGE PORT ILLUSTRATION -->
	<div
		class="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-br from-purple-500/10 via-card to-sky-500/10 p-5"
	>
		<div class="grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
			<div class="space-y-3">
				<div
					class="inline-flex items-center gap-1.5 rounded-full border border-purple-500/35 bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-purple-800 dark:text-purple-300"
				>
					<UsbIcon class="size-3.5" />
					<span>Power, Live Chat &amp; Direct Monitor Video</span>
				</div>

				<h3 class="text-base font-bold tracking-tight text-foreground sm:text-lg">
					What can you connect to the Feather?
				</h3>

				<p class="text-sm leading-relaxed text-muted-foreground">
					The <GlossaryTerm term="usb" label="USB-C" /> port supplies power. With a data cable you can also install firmware or read sensor messages.
					The 22-pin connector on the back of the board can carry video signals.
				</p>

				<div class="flex flex-wrap gap-2 pt-1">
					<Badge variant="outline" class="gap-1 border-sky-500/35 bg-sky-500/10 text-[11px] text-sky-700 dark:text-sky-300">
						<UsbIcon class="size-3" />
						<span>Web Serial</span>
					</Badge>
					<Badge variant="outline" class="gap-1 border-purple-500/35 bg-purple-500/10 text-[11px] text-purple-700 dark:text-purple-300">
						<TvIcon class="size-3" />
						<span>DVI with adapter</span>
					</Badge>
				</div>
			</div>

			<!-- Illustrated USB-C <-> Feather RP2350 <-> HSTX Monitor Diagram -->
			<div class="rounded-xl border border-border/80 bg-zinc-950/95 p-3 shadow-inner">
				<svg
					viewBox="0 0 340 170"
					class="block h-auto w-full select-none"
					role="img"
					aria-label="Illustration showing USB-C connecting a laptop on the left for power and JSON chat, and the 22-pin HSTX port connecting a monitor on the right"
				>
					<!-- Left: Laptop / USB-C -->
					<rect x="8" y="38" width="76" height="84" rx="10" fill="#0c4a6e" fill-opacity="0.55" stroke="#38bdf8" stroke-width="1.3" />
					<text x="46" y="61" text-anchor="middle" fill="#e0f2fe" font-size="9.5" font-weight="800" font-family="var(--font-sans)">Laptop</text>
					<text x="46" y="77" text-anchor="middle" fill="#7dd3fc" font-size="7.5" font-family="var(--font-mono)">5V Power</text>
					<text x="46" y="91" text-anchor="middle" fill="#6ee7b7" font-size="7.5" font-family="var(--font-mono)">.uf2 Flash</text>
					<text x="46" y="105" text-anchor="middle" fill="#fde047" font-size="7.5" font-family="var(--font-mono)">JSON Chat</text>

					<!-- USB-C arrow -->
					<line x1="84" y1="80" x2="112" y2="80" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="4 2.5" />
					<text x="98" y="70" text-anchor="middle" fill="#7dd3fc" font-size="7" font-weight="700" font-family="var(--font-mono)">USB-C</text>

					<!-- Center: Feather RP2350 mini board -->
					<rect x="114" y="32" width="110" height="96" rx="10" fill="#1e293b" stroke="#f59e0b" stroke-width="1.6" />
					<!-- USB-C metal plug left -->
					<rect x="108" y="66" width="14" height="28" rx="3" fill="#cbd5e1" stroke="#64748b" />
					<!-- HSTX ribbon socket right -->
					<rect x="214" y="60" width="14" height="40" rx="2.5" fill="#0f172a" stroke="#c084fc" stroke-width="1.3" />

					<text x="169" y="54" text-anchor="middle" fill="#fde68a" font-size="9" font-weight="800" font-family="var(--font-mono)">FEATHER</text>
					<text x="169" y="68" text-anchor="middle" fill="#f8fafc" font-size="9.5" font-weight="800" font-family="var(--font-mono)">RP2350</text>
					<rect x="136" y="80" width="66" height="20" rx="5" fill="#064e3b" fill-opacity="0.7" stroke="#10b981" stroke-width="1" />
					<text x="169" y="93" text-anchor="middle" fill="#a7f3d0" font-size="7.5" font-weight="700" font-family="var(--font-mono)">+ LiPo Bat</text>
					<text x="169" y="116" text-anchor="middle" fill="#94a3b8" font-size="7" font-family="var(--font-mono)">GP12..19</text>

					<!-- HSTX flat ribbon cable -->
					<line x1="228" y1="74" x2="254" y2="74" stroke="#c084fc" stroke-width="2" />
					<line x1="228" y1="80" x2="254" y2="80" stroke="#e879f9" stroke-width="2" />
					<line x1="228" y1="86" x2="254" y2="86" stroke="#c084fc" stroke-width="2" />
					<text x="241" y="65" text-anchor="middle" fill="#d8b4fe" font-size="7" font-weight="700" font-family="var(--font-mono)">HSTX</text>

					<!-- Right: Monitor / TV -->
					<rect x="256" y="38" width="76" height="62" rx="8" fill="#3b0764" fill-opacity="0.55" stroke="#c084fc" stroke-width="1.4" />
					<rect x="263" y="45" width="62" height="44" rx="4" fill="#0f172a" />
					<!-- Mini colorful pixel bars on monitor -->
					<rect x="270" y="71" width="9" height="12" rx="1.5" fill="#10d694" />
					<rect x="283" y="61" width="9" height="22" rx="1.5" fill="#38bdf8" />
					<rect x="296" y="53" width="9" height="30" rx="1.5" fill="#facc15" />
					<rect x="309" y="65" width="9" height="18" rx="1.5" fill="#fb7185" />
					<!-- Monitor stand -->
					<rect x="288" y="100" width="12" height="10" fill="#64748b" />
					<rect x="276" y="110" width="36" height="5" rx="2" fill="#94a3b8" />
					<text x="294" y="130" text-anchor="middle" fill="#e9d5ff" font-size="8.5" font-weight="700" font-family="var(--font-sans)">DVI Screen</text>
				</svg>
			</div>
		</div>
	</div>

	<!-- 2. FOUR BITE-SIZED FEATURE CARDS -->
	<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
		<div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
			<div class="flex items-center gap-2.5">
				<span class="flex size-10 shrink-0 items-center justify-center rounded-xl border border-sky-500/35 bg-sky-500/15 text-sky-700 dark:text-sky-300">
					<UsbIcon class="size-5" />
				</span>
				<div>
					<h4 class="text-sm font-bold text-foreground">Read the sensor messages</h4>
					<div class="text-xs text-muted-foreground">One reversible cable does it all</div>
				</div>
			</div>
			<p class="text-xs leading-relaxed text-muted-foreground">
				The bundled firmware sends one JSON message per line over USB. Choose <strong>Connect a real board</strong>
				in a browser with Web Serial support and select the board. The board also sends a copy on UART0 TX (GPIO 0) at 115200 baud. The bundled program ignores console commands. Flash &amp; Run changes only the virtual board.
			</p>
			<h5 class="text-xs font-bold text-foreground">Where are USB readings stored?</h5>
			<p class="text-xs leading-relaxed text-muted-foreground">
				Ziggolo keeps up to 120 of the most recent readings in your browser’s memory for the live charts.
				Refreshing or closing the page loses that history. A new USB connection starts a fresh history.
				The bundled firmware does not save a log on the board, and Ziggolo does not upload the readings to a server.
			</p>
			<p class="text-xs leading-relaxed text-muted-foreground">
				To keep a copy, select <strong>Export CSV</strong> in the Sensor Dashboard while the board is connected.
				This downloads the current chart history to your computer.
			</p>
		</div>

		<div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
			<div class="flex items-center gap-2.5">
				<span class="flex size-10 shrink-0 items-center justify-center rounded-xl border border-purple-500/35 bg-purple-500/15 text-purple-700 dark:text-purple-300">
					<MonitorIcon class="size-5" />
				</span>
				<div>
					<h4 class="text-sm font-bold text-foreground">What Is HSTX? (22-Pin Ribbon Port)</h4>
					<div class="text-xs text-muted-foreground">High-Speed Transmit on GP12–GP19</div>
				</div>
			</div>
			<p class="text-xs leading-relaxed text-muted-foreground">
				{hstxNote}
			</p>
		</div>

		<div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
			<div class="flex items-center gap-2.5">
				<span class="flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
					<BatteryChargingIcon class="size-5" />
				</span>
				<div>
					<h4 class="text-sm font-bold text-foreground">Go Cordless with Built-In Battery Charging</h4>
					<div class="text-xs text-muted-foreground">5 V USB → 3.3 V + 200 mA LiPo charger</div>
				</div>
			</div>
			<p class="text-xs leading-relaxed text-muted-foreground">
				The Feather safely steps 5 V USB power down to <strong class="font-semibold text-foreground">3.3 V</strong>
				for the RP2350 and STEMMA sensors—and if you plug in a small <strong class="font-semibold text-foreground">LiPo battery</strong>,
				it automatically charges it whenever USB-C is connected!
			</p>
		</div>

		<div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
			<div class="flex items-center gap-2.5">
				<span class="flex size-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300">
					<RocketIcon class="size-5" />
				</span>
				<div>
					<h4 class="text-sm font-bold text-foreground">From Laptop to Real Gadget in 3 Steps</h4>
					<div class="text-xs text-muted-foreground">Works with MicroZig, MicroPython, C, or Rust</div>
				</div>
			</div>
			<div class="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
				<Badge variant="outline" class="bg-muted/50">1. Write Code</Badge>
				<span class="text-muted-foreground">→</span>
				<Badge variant="outline" class="bg-muted/50">2. Flash via USB-C</Badge>
				<span class="text-muted-foreground">→</span>
				<Badge variant="outline" class="bg-muted/50">3. Stream Live Data!</Badge>
			</div>
			<p class="text-xs text-muted-foreground">
				Even another browser tab can listen live via <code class="font-mono text-foreground">BroadcastChannel("ziggolo-telemetry")</code>.
			</p>
		</div>
	</div>

	<!-- 3. COOL PROJECTS STRIP -->
	<div class="flex flex-wrap items-center gap-2 rounded-xl border border-purple-500/25 bg-purple-500/5 px-4 py-3 text-xs">
		<Gamepad2Icon class="size-4 shrink-0 text-purple-600 dark:text-purple-400" />
		<span class="font-semibold text-foreground">Cool things to build:</span>
		{#each PROJECTS as proj}
			<span class="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-foreground">
				{proj}
			</span>
		{/each}
	</div>
</div>
