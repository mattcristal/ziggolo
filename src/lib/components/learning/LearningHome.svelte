<script lang="ts">
	import { coding } from '$lib/learning/coding.svelte';
	import FollowCode from '../editor/FollowCode.svelte';
	import MemoryDialog from './MemoryDialog.svelte';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Check from '@lucide/svelte/icons/check';
	import Board from '@lucide/svelte/icons/circuit-board';
	import CloudSun from '@lucide/svelte/icons/cloud-sun';
	import Cpu from '@lucide/svelte/icons/cpu';
	import Lamp from '@lucide/svelte/icons/lamp';
	import Code from '@lucide/svelte/icons/code';
	import House from '@lucide/svelte/icons/house';
	import Chevron from '@lucide/svelte/icons/chevron-down';
	import KitPreview from '../KitPreview.svelte';
	import { chapters, chapterFor, allLessons, allProjects as projects } from '$lib/learning/journey';
	import { overview, status, type Progress } from '$lib/learning/progress';
	import { Button } from '../ui/button';

	let { progress, reset }: { progress: Progress; reset: () => void } = $props();
	let stats = $derived(overview(progress));
	let next = $derived(stats.next);
	const icons = [Board, CloudSun, Cpu, Lamp, Code, House];
	let current = $derived(next && chapterFor(next));
</script>

<header class="grid items-center gap-7 rounded-3xl bg-[#141c2b] p-6 text-slate-50 sm:p-9 lg:grid-cols-[1.4fr_1fr]">
	<div>
		<h1 data-view-heading tabindex="-1" class="max-w-[22ch] text-3xl font-bold tracking-tight text-balance outline-none sm:text-4xl">
			{stats.returning ? 'Welcome back!' : 'Learn electronics by doing'}
		</h1>
		{#if next}
			{@const index = progress.entries[next.id]?.index ?? 0}
			<p class="mt-5 text-sm font-medium text-amber-400">{#if current}Chapter {chapters.indexOf(current)+1} · {current.title}{/if} · Step {index+1} of {next.steps.length}</p>
			<h2 class="mt-1 text-xl font-semibold">{next.title}</h2>
			<p class="mt-1 text-sm leading-relaxed text-slate-300">{next.project ? next.steps[index].text : next.description}</p>
			<Button class="ziggolo-primary mt-5 min-h-11 px-5" href={'/learn/' + next.id}>
				{stats.returning ? 'Continue learning' : 'Start your first lesson'} <ArrowRight />
			</Button>
		{:else}
			<p class="mt-4">You finished every lesson and project! Try adapting a project to a new space.</p>
			<Button class="ziggolo-primary mt-5 min-h-11" href="/playground">Explore the Playground <ArrowRight /></Button>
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
			{#if stats.active !== next}<a class="block underline underline-offset-4" href={'/learn/' + stats.active.id}>Last visited · {stats.active.title}</a>{/if}
		{:else}
			<p>Power a virtual board, connect sensors and test your own ideas. No equipment needed.</p>
		{/if}
	</div>
</header>

<div class="mt-9 grid items-start gap-8 lg:grid-cols-[1.5fr_1fr]">
	<section>
		<h2 class="text-2xl font-semibold tracking-tight">Your learning path</h2>
		<p class="mt-1 mb-5 text-sm text-muted-foreground">Follow the chapters in order or jump to any activity.</p>
		<ol>
			{#each chapters as group, i}
				{@const Icon = icons[i]}
				{@const done = group.items.filter(item => status(progress, item) === 'Completed').length}
				<li class="relative pb-3 last:pb-0 before:absolute before:top-10 before:-bottom-3 before:left-5 before:border-l-2 before:border-muted last:before:hidden">
					<details open={current === group} class="group">
						<summary class="relative flex cursor-pointer list-none items-start gap-3 rounded-xl py-2 pr-2 hover:bg-muted/60 [&::-webkit-details-marker]:hidden">
							<span class="grid size-10 shrink-0 place-items-center rounded-xl {done === group.items.length ? 'bg-emerald-100 text-emerald-800' : current === group ? 'bg-amber-400 text-slate-950' : 'bg-muted'}">
								{#if done === group.items.length}<Check aria-label="Completed" />{:else}<Icon class="size-5" />{/if}
							</span>
							<span class="grow">
								<span class="text-xs font-medium text-muted-foreground">Chapter {i+1} · {group.minutes} min · {done}/{group.items.length} complete</span>
								<strong class="mt-0.5 block text-lg leading-snug">{group.title}</strong>
								<span class="mt-1 block text-sm leading-relaxed text-muted-foreground">{group.outcome}</span>
							</span>
							<Chevron class="mt-2 size-5 shrink-0 group-open:rotate-180" />
						</summary>
						<ol class="my-2 ml-8 space-y-1 sm:ml-12">
							{#each group.items as item}
								{@const state = status(progress, item)}
								<li>
									<a href={'/learn/' + item.id} aria-current={next === item ? 'step' : undefined}
										class="flex items-center justify-between gap-2 rounded-xl p-3 text-sm hover:bg-muted aria-current:bg-amber-500/10">
										<span><span class="block font-semibold">{item.title}</span>
											<span class="text-xs text-muted-foreground">{item.project ? 'Project' : 'Lesson'} · {item.minutes} min · {state}</span>
											{#if item.project}<span class="mt-1 block text-muted-foreground">{item.description}</span>{/if}
										</span>
										{#if state === 'Completed'}<Check class="size-4 shrink-0 text-emerald-600" />{:else if next === item}<ArrowRight class="size-5 shrink-0 text-amber-700 dark:text-amber-400" />{/if}
									</a>
								</li>
							{/each}
						</ol>
					</details>
				</li>
			{/each}
		</ol>
	</section>
	<aside class="min-w-0 space-y-5">
		<KitPreview />
		<h2 class="text-lg font-semibold">Try a quick experiment</h2>
		<div class="flex flex-wrap gap-2">
			<Button variant="outline" href="/learn/night-light">Automatic night light</Button>
			<MemoryDialog />
			<Button variant="outline" href="/playground/code" onclick={() => coding.mode = 'guided'}>Guided coding</Button>
		</div>
		<section class="space-y-3 rounded-2xl bg-muted/60 p-5 text-sm leading-relaxed">
			<h2 class="text-lg font-semibold">From sensor to software</h2>
			<p>Follow a 25 lux reading into a Zig program. Inspect the sensor’s message, find the value in memory and see why the light turns purple.</p>
			<FollowCode demo />
			<p class="text-muted-foreground">Then try a hot night. Which rule wins?</p>
		</section>
	</aside>
</div>

{#if stats.milestones.length || stats.concepts.length || progress.coding.length}
	<section class="mt-8 space-y-3 rounded-2xl bg-muted/60 p-5">
		<h2 class="text-lg font-semibold">What you’ve learned</h2>
		<p class="text-sm">{stats.milestones.join(' · ')}</p>
		{#if progress.coding.length}
			<a href="/playground/code" onclick={() => coding.mode = 'guided'} class="block text-sm underline underline-offset-4">Guided coding · {progress.coding.length}/5 challenges completed</a>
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
