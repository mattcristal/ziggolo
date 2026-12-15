<script lang="ts">
	import Compass from '@lucide/svelte/icons/compass';
	import Info from '@lucide/svelte/icons/info';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import Lightbulb from '@lucide/svelte/icons/lightbulb';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import Wrench from '@lucide/svelte/icons/wrench';
	import type { Feedback } from '$lib/learning/feedbackText';

	let { message }: { message?: Feedback | null } = $props();
	const icons = { discovery: Compass, explanation: Info, success: CircleCheck, hint: Lightbulb, warning: TriangleAlert, problem: Wrench };
</script>

<div role="status" aria-atomic="true">
	{#if message}
		{@const Icon = icons[message.kind]}
		<div class="my-3 flex items-start gap-3 rounded-xl px-4 py-3 text-sm motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200 {message.kind === 'success' ? 'bg-emerald-500/10' : 'bg-orange-500/10'}">
			<Icon aria-hidden="true" class="mt-0.5 size-5 shrink-0 {message.kind === 'success' ? 'motion-check text-emerald-700 dark:text-emerald-300' : 'text-orange-700 dark:text-orange-300'}" />
			<div class="max-w-prose">
				<h3 class="font-semibold">{message.title}</h3>
				<p class="mt-0.5 leading-relaxed">{message.text}</p>
				{#key message.title}
					{#if message.more}
						<details class="mt-1.5">
							<summary class="w-fit cursor-pointer font-medium underline-offset-4 hover:underline">Learn more</summary>
							<p class="mt-1 leading-relaxed">{message.more}</p>
						</details>
					{/if}
				{/key}
			</div>
		</div>
	{/if}
</div>
