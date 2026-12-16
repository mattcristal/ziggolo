<script lang="ts">
	import { docsDialog } from '$lib/stores/docsDialog.svelte';
	import { discoveries as hardware, lessonParts } from '$lib/learning/hardware';
	import FollowCode from '../editor/FollowCode.svelte';
	import MemoryDialog from './MemoryDialog.svelte';
	import CoreDialog from "../learning/CoreDialog.svelte";
	import ZigSyntax from './ZigSyntax.svelte';
	import { settingParts } from '$lib/learning/zigSyntax';
	import KitPreview from '../KitPreview.svelte';
	import ChipExplorer from '../guides/ChipExplorer.svelte';
	import Check from '@lucide/svelte/icons/check';
	import HowItWorks from '$lib/components/HowItWorks.svelte';
	import GlossaryText from '$lib/components/GlossaryText.svelte';
	import { onDestroy, tick, untrack } from 'svelte';
	import { ZiggoloEngine } from '$lib/sim/engine.svelte';
	import { provideEngine } from '$lib/sim/context';
	import { advance, prepare, type Progress } from '$lib/learning/progress';
	import { phases, type Lesson } from '$lib/learning/types';
	import { initialLab } from '$lib/learning/labs';
	import { chapter, smartLight } from '$lib/learning/microcontroller';
	import { canAdvance } from '$lib/learning/evaluation';
	import { chapterFor, journey, discoveries, replayTopics } from '$lib/learning/journey';
	import { Button } from '../ui/button';
	import ContextFeedback from './ContextFeedback.svelte';
	import NightLightTrace from './NightLightTrace.svelte';
	import ExperimentPanel from './ExperimentPanel.svelte';

	let { lesson, entry = $bindable(), workshopNext, openLesson }: {
		lesson: Lesson;
		workshopNext?: string;
		entry: Progress['entries'][string];
		openLesson: (id: string, restart?: boolean) => void;
	} = $props();

	const engine = provideEngine(new ZiggoloEngine(true));
	untrack(() => prepare(engine, lesson, entry));
	onDestroy(() => engine.destroy());
	let step = $derived(lesson.steps[entry.index]);
	let component = $derived(lessonParts[lesson.id]);
	let topic = $derived(replayTopics[lesson.id]);
	let next = $derived(workshopNext === undefined ? journey[journey.indexOf(lesson) + 1] : journey.find(l => l.id === workshopNext));
	let nextId = $derived(workshopNext ?? next?.id ?? '');
	let choice = $state<number>();
	let outcome = $state(initialLab());
	let ready = $derived(step && canAdvance(step, engine, choice, outcome));
	let heading = $state<HTMLHeadingElement>();

	async function proceed() {
		if (!advance(entry, lesson, engine, choice, outcome)) return;
		entry.skipped = false;
		choice = undefined;
		outcome = initialLab();
		await tick();
		heading?.focus({ preventScroll: true });
		heading?.scrollIntoView({ block: 'start' });
	}
</script>

{#if lesson.project}
	<div class="mb-6 space-y-2 rounded-xl bg-muted/60 p-4 text-sm">
		<p><strong>Goals</strong> · {lesson.objectives.join(' · ')}</p>
		<p><strong>Parts</strong> · {lesson.project.components}</p>
		<ol class="space-y-2 pt-2" aria-label="Project checklist">
			{#each lesson.steps as item, i}
				<li aria-current={i === entry.index ? 'step' : undefined} class="flex gap-2 text-muted-foreground aria-current:font-medium aria-current:text-foreground">
					<span class="shrink-0">{i < entry.index ? 'Done' : i+1 + '.'}</span>{item.text}
				</li>
			{/each}
		</ol>
	</div>
{:else}
	<ol class="mb-5 grid grid-cols-6 gap-1 text-xs sm:gap-2 sm:text-sm" aria-label="Lesson progress">
		{#each phases as phase, i}
			{@const current = step?.phase === phase}
			{@const done = !step || i < phases.indexOf(step.phase)}
			<li aria-current={current ? 'step' : undefined} class="relative border-t-4 border-muted pt-2 {current ? 'font-semibold' : done ? '' : 'text-muted-foreground'}">
				{#if done}
					<span class="motion-progress absolute inset-x-0 -top-1 h-1 bg-emerald-500"></span>
					<Check class="motion-check size-4 text-emerald-600 sm:hidden" aria-hidden="true" />
					<span class="sr-only">Completed </span>
				{:else}
					{#if current}<span class="absolute inset-x-0 -top-1 h-1 bg-amber-500"></span>{/if}
					<span class="sm:hidden">{i+1}</span>
				{/if}<span class="sr-only sm:not-sr-only">{phase}</span>
			</li>
		{/each}
	</ol>
{/if}
{#key entry.index}
	<h2 bind:this={heading} tabindex="-1" id="guided-setup-title" class="scroll-mt-24 text-xl font-semibold outline-none">{lesson.project ? step ? 'Test ' + (entry.index+1) : 'Project complete' : step?.phase ?? 'Lesson complete'}</h2>
	{#if step}
		{@const meetBoard = lesson.id === 'board' && step.phase === 'Learn'}
		<div class={meetBoard ? 'mt-3 grid items-center gap-3 lg:grid-cols-[0.85fr_1.15fr] lg:gap-10' : ''}>
			<p class="motion-enter my-4 max-w-[66ch] wrap-anywhere text-lg leading-relaxed">
				<GlossaryText text={step.text} terms={step.terms ?? {}} />
			</p>
			{#if meetBoard}<KitPreview />{/if}
		</div>
		{#if step.phase === 'Learn'}
			{#if component}
				{@const part = component}
				<Button variant="outline" aria-haspopup="dialog" class="mb-3 min-h-11 max-w-full whitespace-normal"
					onclick={event => docsDialog.open(part, 'overview', event.currentTarget, engine)}>Explore · {hardware[part].name}</Button>
			{/if}
			{#if lesson.id === 'remember'}<MemoryDialog />{/if}
			{#if lesson.example}<p class="mb-4 max-w-prose text-muted-foreground">{lesson.example}</p>{/if}
			{#if lesson.id === 'program'}
				<div class="max-w-2xl space-y-3">
					<code class="block rounded-xl bg-[#141c2b] p-4 text-sm break-words text-slate-100 sm:text-lg">pub const LUX_DARK_THRESHOLD: f32 = <strong class="text-amber-400">80.0</strong>;</code>
					<p>Read it as “set the darkness limit to 80 lux.” You’ll change just the number 80.0.</p>
					<ZigSyntax parts={settingParts('LUX_DARK_THRESHOLD', '80.0')} />
				</div>
			{:else if ['processor', 'cores', 'helpers'].includes(lesson.id)}<ChipExplorer />{/if}
			{#if lesson.id === "cores"}<div class="mt-2"><CoreDialog /></div>{/if}
		{/if}
		<ExperimentPanel {step} bind:outcome inside={chapter.includes(lesson) || lesson === smartLight} />
		{#if lesson.id === 'night-light' && engine.latestCycle && engine.latestCycle.result.sample?.lux != null && step.goal !== 'lamp'}
			<NightLightTrace cycle={engine.latestCycle} challenge={step.goal === 'dark'} />
		{:else if topic && engine.latestCycle && (step.phase === 'Observe' || step.goal || step.panel === 'trace')}
			<div class="my-3 flex flex-wrap items-center gap-2">
				<HowItWorks label="Show me what happened" {topic} />
				{#if step.phase === 'Observe' && ['program', 'bus', 'monitor', 'instruction', 'decision', 'communication'].includes(lesson.id)}
					<FollowCode cycle={engine.latestCycle} source={engine.flashedCode} />
				{/if}
			</div>
		{/if}
		{#if step.question}
			<div class="my-4 grid max-w-xl gap-2">
				{#each step.question.choices as label, i}
					<button aria-pressed={choice === i} class="rounded-xl border p-4 text-left hover:bg-muted aria-pressed:border-amber-500 aria-pressed:bg-amber-500/10" onclick={() => choice = i}>{label}</button>
				{/each}
			</div>
		{/if}
		{#if step.goal || step.lab || step.question}
			<ContextFeedback {step} {ready} {choice} />
		{/if}
		<div class="mt-5 flex flex-wrap items-center gap-3">
			<Button class="ziggolo-primary min-h-11 px-5 {ready && (step.goal || step.lab || step.question) ? 'motion-confirm' : ''}" disabled={!ready} onclick={proceed}>{entry.index === lesson.steps.length-1 ? lesson.project ? 'Finish project' : 'Finish lesson' : 'Continue'}</Button>
			{#if entry.skipped}
				<Button variant="ghost" onclick={() => entry.skipped = false}>Resume skipped {lesson.project ? 'project' : 'lesson'}</Button>
			{:else}
				<Button variant="ghost" onclick={() => { entry.skipped = true; openLesson(nextId); }}>Skip {lesson.project ? 'project' : 'lesson'}</Button>
			{/if}
		</div>
	{:else}
		<div class="motion-enter my-5 max-w-prose space-y-3 leading-relaxed">
			<p class="font-semibold text-emerald-700 dark:text-emerald-300"><Check class="motion-check mr-1 inline size-5" aria-hidden="true" />Nice work!</p>
			<p>{lesson.summary}</p>
			<p><strong>Key concepts</strong> · {discoveries[lesson.id][0]}</p>
			<p>{discoveries[lesson.id][1]}</p>
			{#if lesson.project}<p><strong>Try next</strong> · {lesson.project.extension}</p>{/if}
		</div>
		{#if workshopNext === undefined && (!next || chapterFor(next) !== chapterFor(lesson))}
			<p class="mb-3 font-semibold">{next ? 'Up next · ' + chapterFor(next).title : 'Try your monitor with a real board'}</p>
		{/if}
		<div class="flex flex-wrap gap-2">
			{#if workshopNext === 'live'}
				<Button class="ziggolo-primary min-h-11" href="#workshop/live">Build with real sensors</Button>
			{:else if workshopNext === ''}
				<Button class="ziggolo-primary min-h-11" href="#workshop">Review your workshop</Button>
			{:else if next}
				<Button class="ziggolo-primary min-h-11 whitespace-normal" onclick={() => openLesson(next.id)}>Next · {next.title}</Button>
			{:else}
				<Button class="ziggolo-primary" href="#learn">Review your progress</Button>
			{/if}
			{#if lesson.id === 'monitor'}<Button variant="outline" href="#workshop/live">Connect real sensors</Button>{/if}
			<Button variant="outline" onclick={() => openLesson(lesson.id, true)}>Replay</Button>
			<Button variant="ghost" href="#workbench">Explore in Playground</Button>
		</div>
	{/if}
{/key}

{#if !lesson.project}
	{#if !chapter.includes(lesson)}
		<details class="my-5 text-sm">
			<summary class="w-fit cursor-pointer font-medium">Dig deeper</summary>
			{#if lesson.id === 'board'}<div class="mt-4"><ChipExplorer /></div>{/if}
			<div class="mt-6 mb-4">
				<HowItWorks {topic} />
			</div>
		</details>
	{/if}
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
{/if}
