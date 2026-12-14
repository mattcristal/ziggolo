<script lang="ts">
	import { tick } from 'svelte';
	import { lessons } from '$lib/learning/lessons';
	import { restore, select, key } from '$lib/learning/progress';
	import { onboarding } from '$lib/stores/onboarding.svelte';
	import { Button } from './ui/button';
	import LessonLayout from './learning/LessonLayout.svelte';

	let { initialLesson }: { initialLesson?: string } = $props();

	function load() {
		let raw;
		try { raw = localStorage.getItem(key); } catch { /* Memory only. */ }
		const saved = restore(raw, onboarding.stepIndex, onboarding.completed);
		const linked = lessons.find(item => item.id === initialLesson);
		if (linked) select(saved, linked);
		return saved;
	}

	let progress = $state(load());
	let lesson = $derived(lessons.find(l => l.id === progress.active) ?? lessons[0]);
	let revision = $state(0);
	let unavailable = $state(false);
	let menu: HTMLDetailsElement;
	let heading: HTMLHeadingElement;
	progress.entries[progress.active] ??= { index: 0 };

	$effect(() => {
		const data = JSON.stringify(progress);
		try { localStorage.setItem(key, data); } catch { unavailable = true; }
	});

	async function openLesson(id: string, restart = false) {
		const next = lessons.find(l => l.id === id);
		if (!next) return;
		select(progress, next, restart);
		if (initialLesson) window.history.replaceState(null, '', '#learn');
		revision++;
		menu.open = false;
		await tick();
		heading.focus({ preventScroll: true });
		window.scrollTo(0, 0);
	}
</script>

<section class="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
	<div class="flex flex-wrap items-center justify-between gap-2 text-sm">
		<details bind:this={menu} class="relative">
			<summary class="cursor-pointer rounded-lg bg-muted px-4 py-3 font-semibold">All lessons · {lessons.filter(l => progress.entries[l.id]?.index === l.steps.length).length}/{lessons.length} complete</summary>
			<nav aria-label="Lessons" class="absolute top-full z-20 mt-2 w-[min(26rem,90vw)] space-y-1 rounded-xl border bg-popover p-2 text-popover-foreground shadow-xl">
				{#each lessons as l, i}
					{@const item = progress.entries[l.id]}
					<button class="flex w-full items-center justify-between gap-3 rounded-lg p-3 text-left hover:bg-muted aria-current:bg-amber-500/15" aria-current={l === lesson ? 'page' : undefined} onclick={() => openLesson(l.id)}>
						<span>{i+1}. {l.title}</span>
						<span class="shrink-0 text-xs text-muted-foreground">{item?.index === l.steps.length ? 'Completed' : item?.skipped ? 'Skipped' : item ? 'In progress' : 'Not started'}</span>
					</button>
				{/each}
			</nav>
		</details>
		<div class="flex flex-wrap">
			<Button variant="ghost" onclick={() => openLesson(lesson.id, true)}>Restart lesson</Button>
			<Button variant="ghost" href="#workbench">Explore freely</Button>
		</div>
	</div>
	{#if unavailable}<p role="status">Storage is unavailable. Progress lasts until you leave Learn.</p>{/if}
	<header class="mt-7 mb-6">
		<p class="text-sm font-medium text-amber-800 dark:text-amber-300">Lesson {lessons.indexOf(lesson)+1} · {lesson.minutes} min · Virtual board</p>
		<h1 data-view-heading bind:this={heading} tabindex="-1" class="mt-2 text-3xl font-bold tracking-tight outline-none sm:text-4xl">{lesson.title}</h1>
		<p class="mt-2 text-muted-foreground">{lesson.description}</p>
	</header>
	{#key revision}
		<LessonLayout {lesson} bind:entry={progress.entries[lesson.id]} {openLesson} />
	{/key}
</section>
