<script lang="ts">
	import { useEngine } from '$lib/sim/context';
	import { FeedbackTracker } from '$lib/learning/feedback';
	import { achieved, note, type Feedback } from '$lib/learning/feedbackText';
	import type { Step } from '$lib/learning/types';
	import FeedbackCard from './FeedbackCard.svelte';

	let { step, ready = false, choice, level = 'all' }: {
		step?: Step;
		ready?: boolean;
		choice?: number;
		level?: string;
	} = $props();
	const engine = useEngine();
	const tracker = new FeedbackTracker();
	let event = $state.raw<Feedback | null>(null);
	let hint = $state(false);
	let message = $derived.by(() => {
		if (level === 'off' || engine.serialConnected) return null;
		if (step?.question && choice !== undefined) {
			return ready ? note('success', 'That’s right!', step.question.choices[choice])
				: note('hint', 'Try again', step.question.feedback);
		}
		if (step?.goal && ready) return achieved(step.goal, engine.parsedConfig);
		if (hint && step?.hint) return note('hint', 'Try this', step.hint);
		if (level === 'problems' && event?.kind !== 'problem' && event?.kind !== 'warning') return null;
		return event;
	});

	$effect(() => {
		if (step?.question || level === 'off') return;
		const next = tracker.update(engine);
		if (next === undefined) return;
		event = next;
		hint = false;
	});
</script>

{#if step?.hint && !ready}
	<button class="my-1 inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-medium text-amber-800 hover:bg-amber-500/10 dark:text-amber-300" aria-expanded={hint} onclick={() => hint = !hint}>
		{hint ? 'Hide hint' : 'Show hint'}
	</button>
{/if}
<FeedbackCard {message} />
