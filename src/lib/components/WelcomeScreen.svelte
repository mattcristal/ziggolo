<script lang="ts">
	import { provideEngine } from '$lib/sim/context';
	import { ZiggoloEngine } from '$lib/sim/engine.svelte';
	import { overview } from '$lib/learning/progress';
	import { loadProgress } from '$lib/learning/storage';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CircuitBoardIcon from '@lucide/svelte/icons/circuit-board';
	import UsbIcon from '@lucide/svelte/icons/usb';
	import HardwareWorkbench from './HardwareWorkbench.svelte';
	import { Button } from '$lib/components/ui/button/index.js';

	let { onConnect, playgroundHref }: {
		onConnect: (trigger: HTMLElement) => void;
		playgroundHref: string;
	} = $props();

	// A single deterministic reading keeps the preview independent of the live board.
	const preview = provideEngine(new ZiggoloEngine(true));
	preview.env.noiseEnabled = false;
	preview.beginLightExperiment();

	const { returning, next } = overview(loadProgress());
</script>

<section class="mx-auto grid min-h-[min(745px,calc(100svh-8rem))] w-full max-w-[1360px] items-center gap-10 px-5 pt-9 pb-12 sm:px-8 sm:pt-14 lg:grid-cols-[minmax(0,0.87fr)_minmax(0,1.13fr)] lg:gap-10 lg:px-10 lg:py-18 xl:gap-16" aria-labelledby="welcome-title">
	<div>
		<h1 id="welcome-title" data-view-heading tabindex="-1" class="max-w-[16ch] text-[clamp(2rem,10vw,2.6rem)] sm:text-[clamp(2.6rem,4.75vw,4.35rem)] text-balance leading-[1.01] font-bold tracking-[-0.065em] outline-none">
			Learn electronics by <span class="text-amber-700 dark:text-amber-400">experimenting.</span>
		</h1>
		<p class="mt-5 max-w-[44ch] text-base leading-relaxed text-muted-foreground sm:mt-6 sm:text-lg">
			Power a virtual board, measure light and temperature, then change the code that controls a light. No equipment or coding experience needed.
		</p>
		<div class="mt-7 flex flex-wrap items-center gap-2.5 sm:mt-9">
			<Button href={next ? '#learn/' + next.id : '#learn'} class="ziggolo-primary min-h-11 gap-2 px-4 sm:min-h-12">
				{!next ? 'Review your progress' : returning ? 'Continue learning' : 'Start your first lesson'} <ArrowRightIcon aria-hidden="true" />
			</Button>
			<Button href={playgroundHref} variant="outline" class="min-h-11 px-4 sm:min-h-12">
				Explore the playground
			</Button>
		</div>
		<Button variant="link" class="mt-3 min-h-10 gap-2 px-0 text-muted-foreground hover:text-foreground" aria-haspopup="dialog" onclick={(event) => onConnect(event.currentTarget)}>
			<UsbIcon aria-hidden="true" /> Connect a real board
		</Button>
	</div>

	<figure class="overflow-hidden rounded-2xl bg-[#141c2b] text-[#e2e8f0] shadow-[0_16px_50px_-25px_#0f172a90] ring-1 ring-white/10 sm:rounded-3xl">
		<figcaption class="flex items-center gap-2.5 px-4 pt-4 pb-3.5 text-sm font-medium sm:px-6 sm:pt-6 sm:pb-5">
			<CircuitBoardIcon class="size-5 text-amber-400" aria-hidden="true" />
			Virtual workbench preview
		</figcaption>
		<div class="mx-3 overflow-hidden rounded-xl bg-[#0c1320] py-3 ring-1 ring-white/8 [--bench-grid:#94a3b81c] [--bench-mat:#0c1320] sm:mx-5 sm:py-6" inert>
			<HardwareWorkbench variant="preview" />
		</div>
		<dl class="grid grid-cols-3 gap-1 px-4 py-4 sm:gap-4 sm:px-6 sm:py-6">
			<div>
				<dt class="text-xs font-medium sm:text-sm">Board</dt>
				<dd class="mt-1 text-[11px] text-slate-400 sm:text-xs">Feather RP2350</dd>
			</div>
			<div>
				<dt class="text-xs font-medium sm:text-sm">Light sensor</dt>
				<dd class="mt-1 text-[11px] text-slate-400 sm:text-xs">BH1750</dd>
			</div>
			<div>
				<dt class="text-xs font-medium sm:text-sm">Weather sensor</dt>
				<dd class="mt-1 text-[11px] text-slate-400 sm:text-xs">BME280</dd>
			</div>
		</dl>
	</figure>
</section>
