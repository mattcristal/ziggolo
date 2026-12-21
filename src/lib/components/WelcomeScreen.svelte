<script lang="ts">
	import KitPreview from './KitPreview.svelte';
	import { onMount } from 'svelte';
	import { hasSavedProgress } from '$lib/learning/progressStorage';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import UsbIcon from '@lucide/svelte/icons/usb';
	import { Button } from '$lib/components/ui/button/index.js';

	let { onConnect }: {
		onConnect: (trigger: HTMLElement) => void;
	} = $props();

	let resume = $state<string>();
	onMount(() => {
		if (!hasSavedProgress()) return;
		void import('$lib/learning/storage').then(({ nextLesson }) => {
			resume = nextLesson();
		}).catch(() => {
			// The Learn link still opens the full catalogue if the preview fails.
		});
	});
</script>

<section class="mx-auto grid min-h-[min(745px,calc(100svh-8rem))] w-full max-w-[1360px] items-center gap-10 px-5 pt-9 pb-12 sm:px-8 sm:pt-14 lg:grid-cols-[minmax(0,0.87fr)_minmax(0,1.13fr)] lg:gap-10 lg:px-10 lg:py-18 xl:gap-16" aria-labelledby="welcome-title">
	<div>
		<h1 id="welcome-title" data-view-heading tabindex="-1" class="max-w-[16ch] text-[clamp(2rem,10vw,2.6rem)] sm:text-[clamp(2.6rem,4.75vw,4.35rem)] text-balance leading-[1.01] font-bold tracking-[-0.065em] outline-none">
			Build your first <span class="text-amber-700 dark:text-amber-400">room monitor.</span>
		</h1>
		<p class="mt-5 max-w-[44ch] text-base leading-relaxed text-muted-foreground sm:mt-6 sm:text-lg">
			Learn how sensors measure light and temperature in your browser. Or connect a real board to see readings from your room. No coding experience needed.
		</p>
		<div class="mt-7 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap">
			<Button href={resume ? '/learn/' + resume : '/learn'} class="ziggolo-primary min-h-11 gap-2 px-5 sm:min-h-12">
				{resume ? 'Continue learning' : 'Learn'} <ArrowRightIcon aria-hidden="true" />
			</Button>
			<Button variant="outline" class="min-h-11 gap-2 px-5 sm:min-h-12" aria-haspopup="dialog" onclick={(event) => onConnect(event.currentTarget)}>
				<UsbIcon aria-hidden="true" /> Connect a real board
			</Button>
		</div>
	</div>

	<KitPreview />
</section>
