<script lang="ts">
	import { onDestroy, tick, untrack } from 'svelte';
	import { ZiggoloEngine } from '$lib/sim/engine.svelte';
	import { provideEngine } from '$lib/sim/context';
	import { advance, prepare, type Progress } from '$lib/learning/progress';
	import { phases, type Lesson } from '$lib/learning/types';
	import { canAdvance } from '$lib/learning/evaluation';
	import { lessons } from '$lib/learning/lessons';
	import { Button } from '../ui/button';
	import ExperimentPanel from './ExperimentPanel.svelte';

	let { lesson, entry = $bindable(), openLesson }: {
		lesson: Lesson;
		entry: Progress['entries'][string];
		openLesson: (id: string, restart?: boolean) => void;
	} = $props();

	const engine = provideEngine(new ZiggoloEngine(true));
	untrack(() => prepare(engine, lesson, entry));
	onDestroy(() => engine.destroy());
	let step = $derived(lesson.steps[entry.index]);
	let next = $derived(lessons.find(l => l.id === lesson.next));
	let choice = $state<number>();
	let ready = $derived(step && canAdvance(step, engine, choice));
	let heading = $state<HTMLHeadingElement>();

	async function proceed() {
		if (!advance(entry, lesson, engine, choice)) return;
		entry.skipped = false;
		choice = undefined;
		await tick();
		heading?.focus({ preventScroll: true });
		heading?.scrollIntoView({ block: 'start' });
	}
</script>

<ol class="mb-7 grid grid-cols-6 gap-1 text-xs sm:gap-2 sm:text-sm" aria-label="Lesson progress">
	{#each phases as phase, i}
		{@const current = step?.phase === phase}
		<li aria-current={current ? 'step' : undefined} class="border-t-4 pt-2 {current ? 'border-amber-500 font-semibold' : !step || i < phases.indexOf(step.phase) ? 'border-emerald-500' : 'border-muted text-muted-foreground'}">
			<span class="sm:hidden">{i+1}</span><span class="sr-only sm:not-sr-only">{phase}</span>
		</li>
	{/each}
</ol>
<details class="mb-5 text-sm">
	<summary class="w-fit cursor-pointer font-medium">Review activities</summary>
	<ol class="mt-3 space-y-3">
		{#each lesson.steps as activity, index}
			<li class="grid gap-1 sm:grid-cols-[8rem_1fr]">
				<span class="font-semibold">{index < entry.index ? 'Completed' : index === entry.index && entry.skipped ? 'Skipped' : 'Unfinished'}</span>
				<span class="max-w-prose text-muted-foreground">{activity.phase} · {activity.text}</span>
			</li>
		{/each}
	</ol>
</details>
{#key entry.index}
	<h2 bind:this={heading} tabindex="-1" id="guided-setup-title" class="scroll-mt-32 text-xl font-semibold outline-none">{step?.phase ?? 'Lesson complete'}</h2>
	{#if step}
		<p class="my-4 max-w-[66ch] text-lg leading-relaxed">{step.text}</p>
		{#if step.hint}
			<details class="mb-4 max-w-prose text-sm">
				<summary class="w-fit cursor-pointer font-medium text-amber-800 dark:text-amber-300">Hint</summary>
				<p class="mt-2 rounded-lg bg-amber-500/10 p-3">{step.hint}</p>
			</details>
		{/if}
		<ExperimentPanel {step} />
		{#if step.question}
			<div class="my-4 grid max-w-xl gap-2">
				{#each step.question.choices as label, i}
					<button aria-pressed={choice === i} class="rounded-xl border p-4 text-left hover:bg-muted aria-pressed:border-amber-500 aria-pressed:bg-amber-500/10" onclick={() => choice = i}>{label}</button>
				{/each}
			</div>
			<p role="status">{choice === undefined ? '' : ready ? 'That’s right!' : step.question.feedback + ' Try again.'}</p>
		{:else if step.goal}
			<p class="mt-3 font-medium text-emerald-800 dark:text-emerald-300" role="status">{ready ? 'Target reached.' : ''}</p>
		{/if}
		<div class="mt-5 flex flex-wrap items-center gap-3">
			<Button class="ziggolo-primary min-h-11 px-5" disabled={!ready} onclick={proceed}>{entry.index === lesson.steps.length-1 ? 'Finish lesson' : 'Continue'}</Button>
			{#if entry.skipped}
				<Button variant="ghost" onclick={() => entry.skipped = false}>Resume skipped lesson</Button>
			{:else}
				<Button variant="ghost" onclick={() => { entry.skipped = true; if (next) openLesson(next.id); }}>Skip lesson</Button>
			{/if}
		</div>
	{:else}
		<p class="my-4 max-w-prose leading-relaxed">{lesson.summary}</p>
		{#if next}
			<Button class="ziggolo-primary min-h-11 whitespace-normal" onclick={() => openLesson(next.id)}>Next · {next.title}</Button>
		{:else}
			<Button class="ziggolo-primary" href="#dashboard">Explore the Playground dashboard</Button>
		{/if}
	{/if}
{/key}
