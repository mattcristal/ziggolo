<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import ZigSyntax from './ZigSyntax.svelte';
	import { settingParts } from '../../learning/zigSyntax';
	import LightScale from './LightScale.svelte';
	import Play from '@lucide/svelte/icons/play';
	import Lightbulb from '@lucide/svelte/icons/lightbulb';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { Button } from '../ui/button';
	import FollowCode from '../editor/FollowCode.svelte';
	import BoardGraphic from '../editor/BoardGraphic.svelte';
	import { highlightZig } from '$lib/utils/zigHighlight';
	import { coding as session, addresses, challenges, explanations, experiments, rooms } from '$lib/learning/coding.svelte';
	import { provideEngine, useEngine } from '$lib/sim/context';
	import { rgbToHex } from '$lib/sim/metrics';

	import { loadProgress, saveProgress } from '$lib/learning/storage';

	const playground = useEngine();
	const board = session.board;
	let checking = $state(false);
	$effect(() => {
		if (!checking || !session.passed) return;
		checking = false;
		const progress = untrack(loadProgress);
		if (!progress.coding.includes(session.index)) {
			progress.coding.push(session.index);
			saveProgress(progress);
		}
	});
	provideEngine(board);
	onMount(() => {
		board.start();
		return () => board.destroy();
	});
	async function transfer() {
		const files = playground.drafts;
		if (files.hasCopy && !confirm('Replace your previous guided copy? Your other editor files will stay unchanged.')) return;
		files.copyChallenge(session.source);
		session.mode = 'full';
		await tick();
		document.querySelector<HTMLElement>('[data-view-heading]')?.focus();
		window.scrollTo(0, 0);
	}
	let heading = $state<HTMLHeadingElement>();
	let hint = $state(false);
	let resultPanel = $state<HTMLDivElement>();
	let runId = $state(0);
	async function run() {
		runId++;
		session.run();
		checking = true;
		await tick();
		if (resultPanel && resultPanel.getBoundingClientRect().top > innerHeight / 2) {
			resultPanel.scrollIntoView({ block: 'start' });
		}
	}
	let task = $derived(session.challenge);
	let cycle = $derived(session.cycle);
	let sample = $derived(cycle?.result.sample);
	let rule = $derived(cycle?.result.decision.rule);
	let color = $derived(rgbToHex(board.neoPixel.r, board.neoPixel.g, board.neoPixel.b));
	let answer = $derived.by(() => {
		if (!cycle) return '';
		switch (session.index) {
			case 0: return rule === 'dark' ? 'Purple' : 'Green';
			case 1: return session.interval === null ? '' : cycle.config.pollIntervalMs < 800 ? 'More often' : cycle.config.pollIntervalMs > 800 ? 'Less often' : 'Just as often';
			case 2: return rule === 'heat' ? 'Yes' : 'No';
			case 3: return session.scanStage >= 2 ? 'One' : '';
			default: return 'Red';
		}
	});
	async function move(index: number) {
		hint = false;
		session.go(index);
		await tick();
		heading?.focus();
	}
</script>

{#key session.index}
<section class="space-y-5 p-4 text-sm leading-relaxed sm:p-6">
	<header>
		<div class="mb-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-orange-800 dark:text-orange-300">
			Challenge {session.index + 1} of {challenges.length}
			<div class="flex w-34 max-w-full gap-1" aria-hidden="true">
				{#each challenges as _, i}
					<span class="h-1 flex-1 rounded-full {i <= session.index ? 'bg-orange-500' : 'bg-muted'}"></span>
				{/each}
			</div>
		</div>
		<h2 bind:this={heading} tabindex="-1" class="text-xl font-bold tracking-tight outline-none sm:text-2xl">{task.title}</h2>
		<p class="mt-1">{task.goal}</p>
	</header>

	<div class="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
		<div class="min-w-0 space-y-4">
			{#if session.index === 0}
				<p>Zig is the language we use to write instructions for the board. <code>const</code> gives a number a name. The number stays fixed until you change it and run again.</p>
			{:else if session.index === 3}
				<p>Both sensors share a connection called I2C. Each has an address so the board can talk to it separately. The scanner asks which addresses respond. The loop below visits addresses in order. The simulator checks the four possible addresses for this kit. The prefix 0x marks a number written in base 16.</p>
				<code class="block rounded-lg bg-muted p-3">for (0x08..0x78) |addr| &#123;</code>
			{/if}
			{#each session.lines as line (line.field)}
				<div class="space-y-2">
					<p>{explanations[line.field]}</p>
					<label class="relative block rounded-xl bg-[#101a30] px-4 py-4 font-mono text-sm text-sky-100">
						{#if cycle && runId}
							{#key runId}<span aria-hidden="true" class="motion-confirm pointer-events-none absolute inset-0 rounded-xl"></span>{/key}
						{/if}
						{line.prefix}<span class="inline-flex items-center gap-1"><input aria-label={line.field}
							class="w-24 rounded-md border border-orange-400 bg-orange-50 px-2 py-1 text-center text-base font-semibold text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
							inputmode="decimal" autocomplete="off" spellcheck="false" aria-invalid={!!line.error}
							value={line.raw} oninput={e => {
								session.draft.values[line.field] = e.currentTarget.value;
								session.invalidate();
							}} />;</span>
					</label>
					{#if !line.error}
						<ZigSyntax parts={settingParts(line.field, line.raw)} />
					{/if}
					{#if line.error}
						<p role="alert" class="text-destructive">{line.error.message}</p>
						<details><summary>Technical details</summary><code class="break-all">{line.error.detail}</code></details>
					{/if}
				</div>
			{/each}
			<details>
				<summary>View complete program</summary>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard scrolling for the read-only program) -->
				<pre tabindex="0" aria-label="Complete example" class="program mt-2 h-72 overflow-auto rounded-lg bg-[#101a30] p-3 font-mono text-xs text-slate-100">{@html highlightZig(session.source)}</pre>
				<p class="mt-2">The highlighted names stand for settings. Run the program to see how they affect the board.</p>
				{#each session.lines as line}
					<p class="mt-1"><code>{line.field}</code> · {explanations[line.field]}</p>
				{/each}
			</details>
			<fieldset>
				<legend class="mb-2 font-semibold">{task.question}</legend>
				<div class="flex flex-wrap gap-2">
					{#each task.choices as choice}
						<Button variant={session.draft.prediction === choice ? 'default' : 'outline'}
							aria-pressed={session.draft.prediction === choice}
							onclick={() => { session.draft.prediction = choice; session.invalidate(); }}>{choice}</Button>
					{/each}
				</div>
			</fieldset>
			<div class="flex flex-wrap gap-2">
				<Button size="lg" disabled={!session.draft.prediction || session.lines.some(line => line.error)}
					onclick={run}><Play />Run program</Button>
				<Button variant="ghost" aria-expanded={hint} onclick={() => hint = !hint}><Lightbulb />Hint</Button>
				<Button variant="ghost" onclick={() => { session.reset(); hint = false; }}><RotateCcw />Reset code</Button>
			</div>
			{#if hint}<p class="rounded-lg bg-muted p-3">{task.hint}</p>{/if}
		</div>

		<div bind:this={resultPanel} class="min-w-0 scroll-mt-20 space-y-3 rounded-xl bg-muted/60 p-4">
			<div class="flex flex-wrap justify-between gap-2 font-semibold">
				Live board preview
				<span class="flex items-center gap-2"><span class="size-3 rounded-full" style:background={color}></span>
					{cycle ? rule === 'scan' ? 'Scanner' : rule === 'heat' ? 'Red' : rule === 'dark' ? 'Purple' : 'Green' : 'Last program'}</span>
			</div>
			{#if cycle}<FollowCode source={session.source} {cycle} />{/if}
			<div class="mx-auto max-w-72"><BoardGraphic {color} runId={cycle ? runId : 0} led={!!sample} /></div>
			{#if !cycle}
				<p class="text-muted-foreground">Choose a prediction and run the program to see what happens. It’s fine to guess.</p>
			{:else}
				{#key runId}<h3 class="result font-semibold">Actual result</h3>{/key}
				{#if session.index === 4}
					<div class="flex flex-wrap gap-2">
						{#each rooms as room, i}
							<Button variant="outline" aria-pressed={session.room === i} onclick={() => session.testRoom(i)}>
								{room.name}{session.tested.includes(i) ? ' · passed' : ''}
							</Button>
						{/each}
					</div>
				{/if}
				{#if session.index === 3}
					<p class="font-mono">{addresses(cycle).join(' · ')}</p>
					<Button variant="outline" onclick={() => session.toggleWeather()}>
						{board.cable2Connected ? 'Disconnect' : 'Reconnect'} weather sensor
					</Button>
				{:else if sample}
					<p class="font-mono">{rooms[session.room].name} · {sample.lux} lux · {sample.temp_c} °C</p>
					{#if session.index === 1}
						<p>Live monitor · Time since start</p>
						<div class="flex flex-wrap gap-2 font-mono text-xs">
							{#each board.history.slice(-4) as reading}
								<span class="rounded bg-background px-2 py-1">{reading.t_ms} ms</span>
							{/each}
						</div>
						<p>{session.interval === null ? 'Waiting for the next reading…' : `Last gap: ${session.interval} ms. Target: ${cycle.config.pollIntervalMs} ms.`}</p>
					{/if}
				{/if}
				<div role="status" class="space-y-2">
					{#if session.index === 3}
						<p>{session.scanStage === 1 ? 'Both sensors answered. Unplug the weather sensor to find its address.' : board.cable2Connected ? '0x76 came back when the weather sensor reconnected. The light sensor kept 0x23.' : 'Only 0x23 answered. Reconnect the weather sensor to see its address again.'}</p>
					{:else if session.index === 1}
						<p>A shorter wait gives you more readings each second. Browser timing can vary slightly.</p>
					{:else if sample && sample.temp_c !== null && sample.lux !== null}
						{#if session.index !== 0}
							<p>{sample.temp_c} °C {rule === 'heat' ? 'reaches or exceeds' : 'is below'} the {cycle.config.tempWarnC} °C limit. {rule === 'heat' ? 'The red warning takes priority over darkness.' : 'The board checks the light next.'}</p>
						{/if}
						{#if rule !== 'heat'}
							<LightScale limit={cycle.config.luxDarkThreshold} measured={sample.lux} />
							<p>{sample.lux} lux is {rule === 'dark' ? 'below' : 'at or above'} {cycle.config.luxDarkThreshold} lux, so the LED turns {rule === 'dark' ? 'purple' : 'green'}.</p>
						{/if}
					{/if}
					{#if answer}
						<p class="text-muted-foreground">You predicted “{session.draft.prediction}”. {answer === session.draft.prediction ? 'That matches the rule.' : `The rule gives “${answer}”.`}</p>
					{/if}
					{#if session.finished}
						<p class="font-semibold">All five challenges complete. You used two limits to give one light three different meanings.</p>
					{:else if session.passed}
						<p class="font-semibold">Challenge complete</p>
						<p>{experiments[session.index]}</p>
					{:else if session.index === 4}
						<p>{session.tested.length} of 3 rooms passed. {session.tested.length === 3 ? 'Remember to change both limits.' : 'Test each room or adjust the limits and run again.'}</p>
					{:else if session.index === 0 || session.index === 2 || (session.index === 1 && cycle.config.pollIntervalMs === 800)}
						<p>Try again. {task.goal}</p>
					{/if}
				</div>
			{/if}
			<div class="flex flex-wrap justify-between gap-2">
				{#if session.index > 0}
					<Button variant="ghost" onclick={() => move(session.index - 1)}>Previous</Button>
				{/if}
				{#if session.finished}
					<Button onclick={transfer}>Continue in full editor</Button>
				{:else}
					<Button class="ml-auto" disabled={!session.passed}
						onclick={() => session.index === challenges.length - 1 ? session.finished = true : move(session.index + 1)}>
						Continue <ArrowRight />
					</Button>
				{/if}
			</div>
		</div>
	</div>
	<p class="border-t pt-3 text-xs leading-relaxed text-muted-foreground">Simulation only. This practice board reads supported settings from example programs. It does not compile Zig or flash physical hardware. Use the full editor for the playground board.</p>
</section>
{/key}

<style>
	.program :global(.zig-const) { color: #fed7aa; background: #f59e0b26; }
	.program :global(.zig-number) { color: #ffa8b7; }
	.program :global(.zig-comment) { color: #acbbcd; }
	@media (prefers-reduced-motion: no-preference) {
		.result { animation: reveal var(--motion-ui) 320ms backwards; }
	}
	@keyframes reveal { from { opacity: .35; } }
	summary { cursor: pointer; font-weight: 500; }
</style>
