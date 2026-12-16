<script lang="ts">
	import { coding } from '$lib/learning/coding.svelte';
	import MemoryDialog from './MemoryDialog.svelte';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Check from '@lucide/svelte/icons/check';
	import Moon from '@lucide/svelte/icons/moon';
	import Thermometer from '@lucide/svelte/icons/thermometer';
	import House from '@lucide/svelte/icons/house';
	import { lessons } from '$lib/learning/lessons';
	import Lamp from '@lucide/svelte/icons/lamp';
	import { chapter, chapterTitle, smartLight } from '$lib/learning/microcontroller';
	import { allLessons, allProjects as projects } from '$lib/learning/journey';
	import { overview, status, type Progress } from '$lib/learning/progress';
	import { Button } from '../ui/button';

	let { progress, reset }: { progress: Progress; reset: () => void } = $props();
	let stats = $derived(overview(progress));
	let next = $derived(stats.next);
	const icons = [Moon, Thermometer, House, Lamp];
</script>

<header class="grid items-center gap-7 rounded-3xl bg-[#141c2b] p-6 text-slate-50 sm:p-9 lg:grid-cols-[1.4fr_1fr]">
	<div>
		<h1 data-view-heading tabindex="-1" class="max-w-[22ch] text-3xl font-bold tracking-tight text-balance outline-none sm:text-4xl">
			{stats.returning ? 'Welcome back!' : 'Ready to discover how electronics work?'}
		</h1>
		{#if next}
			{@const index = progress.entries[next.id]?.index ?? 0}
			<p class="mt-5 text-sm font-medium text-amber-400">{#if chapter.includes(next)}{chapterTitle} · {/if}{next.project ? 'Project' : 'Lesson'} {next.project ? projects.indexOf(next)+1 : (chapter.includes(next) ? chapter : lessons).indexOf(next)+1} · Step {index+1} of {next.steps.length}</p>
			<h2 class="mt-1 text-xl font-semibold">{next.title}</h2>
			<p class="mt-1 text-sm leading-relaxed text-slate-300">{next.project ? next.steps[index].text : next.description}</p>
			<Button class="ziggolo-primary mt-5 min-h-11 px-5" href={'#learn/' + next.id}>
				{stats.returning ? 'Continue learning' : 'Start your first lesson'} <ArrowRight />
			</Button>
		{:else}
			<p class="mt-4">You finished every lesson and project! Try adapting a project to a new space.</p>
			<Button class="ziggolo-primary mt-5 min-h-11" href="#workbench">Explore the Playground <ArrowRight /></Button>
		{/if}
	</div>
	<div class="space-y-3 text-sm text-slate-300">
		<p class="flex items-center justify-between font-medium text-white">Overall progress <span>{Math.round(100 * stats.activities / stats.total)}%</span></p>
		<div class="h-2 overflow-hidden rounded-full bg-slate-700"><div class="motion-progress h-full bg-amber-400" style:width={100 * stats.activities / stats.total + '%'}></div></div>
		<p>{stats.lessons}/{allLessons.length} lessons · {stats.built}/{projects.length} projects</p>
		{#if stats.returning}
			<p>{stats.activities}/{stats.total} activities · {stats.challenges} experiment checks passed</p>
			{#if stats.last}
				{@const index = progress.entries[stats.last.id].index - 1}
				<p class="border-t border-white/15 pt-3">Last completed activity<br/><strong class="text-white">{stats.last.title} · {stats.last.steps[index].phase} {index+1}/{stats.last.steps.length}</strong></p>
			{/if}
			{#if stats.active !== next}<a class="block underline underline-offset-4" href={'#learn/' + stats.active.id}>Last visited · {stats.active.title}</a>{/if}
		{:else}
			<p>Power a virtual board, connect sensors and test your own ideas. No equipment needed.</p>
		{/if}
	</div>
</header>

<div class="mt-9 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
	<section>
		<h2 class="text-2xl font-semibold tracking-tight">Your learning path</h2>
		<p class="mt-1 mb-4 text-sm text-muted-foreground">Follow the steps in order or jump to any lesson.</p>
		{#snippet path(items: typeof lessons)}
			<ol>
				{#each items as lesson, i}
					{@const state = status(progress, lesson)}
					<li>
						<a href={'#learn/' + lesson.id} class="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-muted sm:px-4 {next === lesson ? 'bg-amber-500/10' : ''}">
							<span class="grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold {state === 'Completed' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : next === lesson ? 'bg-amber-500 text-zinc-950' : 'bg-muted'}">
								{#if state === 'Completed'}<Check class="size-4" />{:else}{i+1}{/if}
							</span>
							<span class="grow font-medium">{lesson.title}</span>
							<span class="text-xs text-muted-foreground sm:shrink-0">{state}</span>
						</a>
					</li>
				{/each}
			</ol>
		{/snippet}
		{@render path(lessons)}
		<div class="mt-4"><MemoryDialog /></div>
		<details class="mt-6 border-t pt-5" open={!!next && (chapter.includes(next) || next === smartLight)}>
			<summary class="cursor-pointer text-xl font-semibold">{chapterTitle}</summary>
			<p class="my-3 text-sm text-muted-foreground">Eight short lessons · Follow a reading through memory, a processor and the LED.</p>
			{@render path(chapter)}
			<a href={'#learn/' + smartLight.id} class="block rounded-xl p-3 font-medium hover:bg-muted">Final project · {smartLight.title}</a>
		</details>
	</section>
	<section>
		<h2 class="text-2xl font-semibold tracking-tight">Final projects</h2>
		<p class="mt-1 text-sm text-muted-foreground">Put your skills to work whenever you’re ready.</p>
		<ul class="mt-3 divide-y">
			{#each projects as project, i}
				{@const Icon = icons[i]}
				<li>
					<a href={'#learn/' + project.id} class="flex items-start gap-3 rounded-lg px-2 py-5 hover:bg-muted">
						<Icon class="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-400" />
						<div>
							<h3 class="font-semibold">{project.title}</h3>
							<p class="mt-1 text-sm leading-relaxed text-muted-foreground">{project.description}</p>
							<p class="mt-2 text-xs font-medium">{status(progress,project)} · {project.minutes} min</p>
						</div>
					</a>
				</li>
			{/each}
		</ul>
	</section>
</div>

{#if stats.milestones.length || stats.concepts.length || progress.coding.length}
	<section class="mt-8 space-y-3 rounded-2xl bg-muted/60 p-5">
		<h2 class="text-lg font-semibold">What you’ve learned</h2>
		<p class="text-sm">{stats.milestones.join(' · ')}</p>
		{#if progress.coding.length}
			<a href="#code" onclick={() => coding.mode = 'guided'} class="block text-sm underline underline-offset-4">Guided coding · {progress.coding.length}/5 challenges completed</a>
		{/if}
		{#if stats.concepts.length}
			<details class="text-sm">
				<summary class="cursor-pointer font-medium">Review concepts</summary>
				<ul class="mt-2 list-inside list-disc space-y-1 text-muted-foreground">
					{#each stats.concepts as concept}<li>{concept}</li>{/each}
				</ul>
			</details>
		{/if}
	</section>
{/if}
<footer class="mt-8 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm text-muted-foreground">
	<p>Progress is saved in this browser only. No account needed.</p>
	{#if stats.returning}<Button variant="ghost" onclick={reset}>Reset learning progress</Button>{/if}
</footer>
