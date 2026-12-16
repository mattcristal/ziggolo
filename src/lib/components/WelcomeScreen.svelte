<script lang="ts">
	import KitPreview from './KitPreview.svelte';
	import { overview } from '$lib/learning/progress';
	import { loadProgress } from '$lib/learning/storage';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import UsbIcon from '@lucide/svelte/icons/usb';
	import { Button } from '$lib/components/ui/button/index.js';

	let { onConnect, playgroundHref }: {
		onConnect: (trigger: HTMLElement) => void;
		playgroundHref: string;
	} = $props();

	const { returning, next } = overview(loadProgress());
</script>

<section class="mx-auto grid min-h-[min(745px,calc(100svh-8rem))] w-full max-w-[1360px] items-center gap-10 px-5 pt-9 pb-12 sm:px-8 sm:pt-14 lg:grid-cols-[minmax(0,0.87fr)_minmax(0,1.13fr)] lg:gap-10 lg:px-10 lg:py-18 xl:gap-16" aria-labelledby="welcome-title">
	<div>
		<h1 id="welcome-title" data-view-heading tabindex="-1" class="max-w-[16ch] text-[clamp(2rem,10vw,2.6rem)] sm:text-[clamp(2.6rem,4.75vw,4.35rem)] text-balance leading-[1.01] font-bold tracking-[-0.065em] outline-none">
			Build your first <span class="text-amber-700 dark:text-amber-400">room monitor.</span>
		</h1>
		<p class="mt-5 max-w-[44ch] text-base leading-relaxed text-muted-foreground sm:mt-6 sm:text-lg">
			Measure light and temperature with two sensors. Practice in your browser, then connect a real board to see your room’s readings on your computer. No coding experience needed.
		</p>
		<div class="mt-7 flex flex-wrap items-center gap-2.5 sm:mt-9">
			<Button href="#workshop" class="ziggolo-primary min-h-11 gap-2 px-4 sm:min-h-12">
				Open the one-day workshop <ArrowRightIcon aria-hidden="true" />
			</Button>
			<Button href={next ? '#learn/' + next.id : '#learn'} variant="outline" class="min-h-11 px-4 sm:min-h-12">
				{!next ? 'Review progress' : returning ? 'Continue learning' : 'Learn without a kit'}
			</Button>
		</div>
		<div class="mt-3 flex flex-wrap gap-x-6">
			<Button href={playgroundHref} variant="link" class="min-h-10 px-0 text-muted-foreground">
				Explore the playground
			</Button>
			<Button variant="link" class="min-h-10 gap-2 px-0 text-muted-foreground hover:text-foreground" aria-haspopup="dialog" onclick={(event) => onConnect(event.currentTarget)}>
				<UsbIcon aria-hidden="true" /> Connect a real board
			</Button>
		</div>
	</div>

	<KitPreview />
</section>
