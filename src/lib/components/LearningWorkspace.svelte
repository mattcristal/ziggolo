<script lang="ts">
	import { tick } from 'svelte';
	import { workshopLessons, nextWorkshopStep } from '$lib/learning/workshop';
	import { journey, allProjects } from '$lib/learning/journey';
	import { chapter, chapterTitle, smartLight } from '$lib/learning/microcontroller';
	import { lessons } from '$lib/learning/lessons';
	import { restore, select, status } from '$lib/learning/progress';
	import { loadProgress, saveProgress } from '$lib/learning/storage';
	import { Button } from './ui/button';
	import LearningHome from './learning/LearningHome.svelte';

	let { initialLesson, workshop = false }: { initialLesson?: string; workshop?: boolean } = $props();

	function load() {
		const saved = loadProgress();
		const linked = journey.find(item => item.id === initialLesson);
		if (linked) select(saved, linked);
		return saved;
	}

	let progress = $state(load());
	let lesson = $derived(journey.find(l => l.id === initialLesson));
	let revision = $state(0);
	let unavailable = $state(false);
	let heading = $state<HTMLHeadingElement>();

	$effect(() => {
		unavailable = !saveProgress(progress);
	});

	async function openLesson(id: string, restart = false) {
		if (!lesson || id !== lesson.id) {
			const base = workshop ? 'workshop' : 'learn';
			window.location.hash = id ? base + '/' + id : base;
			return;
		}
		select(progress, lesson, restart);
		revision++;
		await tick();
		heading?.focus({ preventScroll: true });
		window.scrollTo(0, 0);
	}

	function reset() {
		if (window.confirm('Reset all lessons, projects and milestones in this browser? Your Playground settings will stay the same.')) {
			progress = restore();
			window.scrollTo(0, 0);
		}
	}
</script>

<section class="mx-auto w-full max-w-6xl px-4 py-4 sm:px-8 sm:py-8">
	{#if unavailable}<p role="status">Storage is unavailable. Progress lasts until you reload or close this tab.</p>{/if}
	{#if lesson}
		{@const group = workshop ? workshopLessons : lesson.project ? allProjects : chapter.includes(lesson) ? chapter : lessons}
		{@const kind = lesson.project ? 'Project' : 'Lesson'}
		<div class="flex flex-wrap items-center justify-between gap-2 text-sm">
			<Button variant="outline" href={workshop ? '#workshop' : '#learn'}>{workshop ? 'Workshop plan' : 'All activities'}</Button>
			<details class="relative ml-auto">
				<summary class="cursor-pointer rounded-lg bg-muted px-4 py-3 font-semibold">{kind}s · {group.filter(l => status(progress,l) === 'Completed').length}/{group.length} complete</summary>
				<nav aria-label={kind + 's'} class="absolute top-full right-0 z-20 mt-2 w-[min(26rem,85vw)] space-y-1 rounded-xl border bg-popover p-2 text-popover-foreground shadow-xl max-h-[55vh] overflow-y-auto">
					{#each group as l, i}
						<a class="flex items-center justify-between gap-3 rounded-lg p-3 hover:bg-muted aria-current:bg-amber-500/15" aria-current={l === lesson ? 'page' : undefined} href={(workshop ? '#workshop/' : '#learn/') + l.id}>
							<span>{i+1}. {l.title}</span><span class="text-xs text-muted-foreground">{status(progress,l)}</span>
						</a>
					{/each}
				</nav>
			</details>
		</div>
		<header class="mt-4 mb-5">
			<p class="text-sm font-medium text-amber-800 dark:text-amber-300">{#if workshop}Workshop ·{' '}{:else if group === chapter || lesson === smartLight}{chapterTitle} ·{' '}{/if}{kind} {group.indexOf(lesson)+1} · {lesson.minutes} min · Virtual board</p>
			<h1 data-view-heading bind:this={heading} tabindex="-1" class="mt-2 text-3xl font-bold tracking-tight outline-none sm:text-4xl">{lesson.title}</h1>
			<p class="mt-2 text-muted-foreground">{lesson.description}</p>
		</header>
		{#await import('./learning/LessonLayout.svelte')}
			<p role="status">Loading activity…</p>
		{:then { default: LessonLayout }}
			{#key revision}
				<LessonLayout {lesson} workshopNext={workshop ? nextWorkshopStep(lesson.id) ?? '' : undefined} bind:entry={progress.entries[lesson.id]} {openLesson} />
			{/key}
		{:catch}
			<p role="alert">This activity could not load. Check your connection and reload the page.</p>
		{/await}
		{#if status(progress, lesson) !== 'Completed'}
			<div class="mt-6 flex flex-wrap gap-2 border-t pt-3">
				<Button variant="ghost" onclick={() => openLesson(progress.active, true)}>Restart {kind.toLowerCase()}</Button>
				<Button variant="ghost" href="#workbench">Explore in Playground</Button>
			</div>
		{/if}
	{:else}
		<LearningHome {progress} {reset} />
	{/if}
</section>
