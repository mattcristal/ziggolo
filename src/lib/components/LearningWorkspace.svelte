<script lang="ts">
	import { tick } from 'svelte';
	import { journey, projects } from '$lib/learning/journey';
	import { lessons } from '$lib/learning/lessons';
	import { restore, select, status } from '$lib/learning/progress';
	import { loadProgress, saveProgress } from '$lib/learning/storage';
	import { Button } from './ui/button';
	import LessonLayout from './learning/LessonLayout.svelte';
	import LearningHome from './learning/LearningHome.svelte';

	let { initialLesson }: { initialLesson?: string } = $props();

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
			window.location.hash = id ? 'learn/' + id : 'learn';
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

<section class="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
	{#if unavailable}<p role="status">Storage is unavailable. Progress lasts until you reload or close this tab.</p>{/if}
	{#if lesson}
		{@const group = lesson.project ? projects : lessons}
		{@const kind = lesson.project ? 'Project' : 'Lesson'}
		<div class="flex flex-wrap items-center justify-between gap-2 text-sm">
			<Button variant="outline" href="#learn">Learning home</Button>
			<details class="relative max-sm:ml-auto">
				<summary class="cursor-pointer rounded-lg bg-muted px-4 py-3 font-semibold">All {kind.toLowerCase()}s · {group.filter(l => status(progress,l) === 'Completed').length}/{group.length} complete</summary>
				<nav aria-label={kind + 's'} class="absolute top-full left-0 z-20 mt-2 w-[min(26rem,85vw)] space-y-1 rounded-xl border bg-popover p-2 text-popover-foreground shadow-xl max-h-[55vh] overflow-y-auto max-sm:right-0 max-sm:left-auto">
					{#each group as l, i}
						<a class="flex items-center justify-between gap-3 rounded-lg p-3 hover:bg-muted aria-current:bg-amber-500/15" aria-current={l === lesson ? 'page' : undefined} href={'#learn/' + l.id}>
							<span>{i+1}. {l.title}</span><span class="text-xs text-muted-foreground">{status(progress,l)}</span>
						</a>
					{/each}
				</nav>
			</details>
			<div class="flex flex-wrap sm:ml-auto">
				<Button variant="ghost" onclick={() => openLesson(progress.active, true)}>Restart {kind.toLowerCase()}</Button>
				<Button variant="ghost" href="#workbench">Explore freely</Button>
			</div>
		</div>
		<header class="mt-7 mb-6">
			<p class="text-sm font-medium text-amber-800 dark:text-amber-300">{kind} {group.indexOf(lesson)+1} · {lesson.minutes} min · Virtual board</p>
			<h1 data-view-heading bind:this={heading} tabindex="-1" class="mt-2 text-3xl font-bold tracking-tight outline-none sm:text-4xl">{lesson.title}</h1>
			<p class="mt-2 text-muted-foreground">{lesson.description}</p>
		</header>
		{#key revision}
			<LessonLayout {lesson} bind:entry={progress.entries[lesson.id]} {openLesson} />
		{/key}
	{:else}
		<LearningHome {progress} {reset} />
	{/if}
</section>
