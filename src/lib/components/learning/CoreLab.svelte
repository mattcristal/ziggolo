<script lang="ts">
	import { Button } from '../ui/button';
	import ChipMap from '../guides/ChipMap.svelte';
	import { baseline, movable, schedule } from '$lib/learning/cores';
	import { datasheet } from '$lib/data/hardwareDocs';

	let mode = $state(0);
	let assigned = $state(['B', 'C']);
	let time = $state(0);
	let playing = $state(false);
	let plan = $derived(schedule(mode, assigned));
	let done = $derived(time === plan.total);
	let current = $derived(plan.jobs.filter(job => job.start <= time && time < job.end));
	let highlights = $derived(current.map(job => 'core' + job.core).concat(mode === 2 && !done ? ['sram'] : []));

	function reset() {
		playing = false;
		time = 0;
	}

	$effect(() => {
		if (!playing) return;
		const timer = setInterval(() => {
			time++;
			if (done) playing = false;
		}, 900);
		return () => clearInterval(timer);
	});
</script>

<div class="space-y-4 p-3 text-sm leading-relaxed sm:p-6">
	<p>A processor core follows a sequence of instructions. With two cores, a chip can keep a clock
		moving while it calculates an average. Tasks that make progress over the same period run
		<strong>concurrently</strong>. The RP2350 normally starts your application on Core 0.
		Core 1 waits until your program launches it.</p>
	<div class="flex flex-wrap gap-1 rounded-xl bg-muted p-1" role="group" aria-label="Experiment">
		{#each ['One core', 'Two cores', 'Shared information'] as name, i}
			<Button class="min-h-10 grow" variant={mode === i ? 'outline' : 'ghost'}
				aria-pressed={mode === i} onclick={() => { reset(); mode = i; }}>{i+1} · {name}</Button>
		{/each}
	</div>
	{#if mode === 1}
		<fieldset class="flex flex-wrap gap-x-5">
			<legend>Choose work for Core 1. Changes rewind the timeline. Try moving only the alert.</legend>
			{#each movable as job, i}
				<label class="flex min-h-10 cursor-pointer items-center gap-2">
					<input type="checkbox" class="size-4 accent-orange-600" value={job.id} bind:group={assigned} onchange={reset} />
					{job.id} · {['Dashboard', 'Display', 'Alert'][i]}
				</label>
			{/each}
		</fieldset>
	{:else if mode === 2}
		<p>Both cores can use the same memory. Here they share one slot for a temperature.
			Step through two readings to see who can use the slot next.</p>
	{:else}
		<p>Run four tasks in order. Watch how long the alert waits even after the average is ready.</p>
	{/if}
	<div class="grid items-center gap-4 md:grid-cols-[15rem_1fr]">
		<div inert class="mx-auto w-full max-w-56"><ChipMap detailed={false} {highlights} /></div>
		<div class="min-w-0 space-y-3">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<strong class="tabular-nums">Tick {time} / {plan.total}</strong>
				<div class="flex gap-1">
					<Button class="ziggolo-primary" onclick={() => {
						if (done) reset();
						playing = !playing;
					}}>{playing ? 'Pause' : done ? 'Replay' : time ? 'Resume' : 'Start'}</Button>
					<Button variant="outline" disabled={done} onclick={() => { playing = false; time++; }}>Step</Button>
					<Button variant="ghost" onclick={reset}>Reset</Button>
				</div>
			</div>
			{#each plan.lanes as lane, i}
				<div>
					<strong>Core {i}</strong> · {lane.busy} busy · {lane.waiting} waiting
					<div class="mt-1 flex gap-0.5" aria-hidden="true">
						{#each lane.slots as job, t}
							<span class="grid h-8 flex-1 place-items-center rounded font-mono font-bold"
								class:idle={!job} class:past={t < time} class:now={t === time}>{job?.id ?? '–'}</span>
						{/each}
					</div>
				</div>
			{/each}
			<p class="text-xs text-muted-foreground">Each block takes one tick. Orange marks the next tick. Stripes show waiting, including idle time after work ends.</p>
		</div>
	</div>
	<div role="status" class="rounded-xl bg-muted p-3">
		<strong>{done ? 'Finished' : current.map(job => 'Core ' + job.core + ' · ' + job.label).join(' / ')}</strong>
		{#if mode === 2}
			<p>{#if done}
				24 °C exceeds the limit. Alert on. The slot is free again.
			{:else if current[0].id === 'A'}
				Slot empty. Core 1 waits for Core 0 to finish writing.
			{:else if current[0].id === 'B'}
				18 °C ready. Core 0 waits so it won’t overwrite the reading during the check.
			{:else if current[0].id === 'C'}
				18 °C is below the limit. Alert off. Core 1 released the slot and waits for the next reading.
			{:else}
				24 °C ready. Core 1 can now check the new reading.
			{/if}</p>
			Coordinating when each core may use a shared resource is called synchronization.
		{:else if mode === 1}
			<p>Finish at tick {plan.total} compared with {baseline.total} on one core ({baseline.total - plan.total} ticks saved).
			Only overlapping work saves time. A second core can’t halve every run because D needs A’s result.
			{#if assigned.length === 1 && assigned.includes('D') && time < plan.jobs[0].end}Core 1 is waiting for the average.{/if}</p>
		{:else}
			<p>One core takes {plan.total} ticks. The alert needs the average at tick 4 but must also wait behind the dashboard and display.</p>
		{/if}
	</div>
	<ul class="divide-y">
		{#each plan.jobs as job, i}
			<li class="flex flex-wrap justify-between gap-x-3 py-2">
				<span><strong>{job.id}</strong> · {job.label} ({job.duration} ticks){job.needs ? ' · needs ' + job.needs : ''}</span>
				<span class="tabular-nums">Core {job.core} · {time >= job.end ? 'Ready' : 'Due'} at {job.end}
					{#if mode === 1} · single core at {baseline.jobs[i].end}{/if}</span>
			</li>
		{/each}
	</ul>
	<details class="space-y-2">
		<summary class="cursor-pointer font-semibold">Inside the RP2350 · architecture and coordination</summary>
		<p>The rules for machine instructions are called an instruction set architecture.
			Each of the two core positions can use an Arm Cortex-M33 (Armv8-M) or a Hazard3 (RISC-V).
			When reset ends, hardware checks the architecture selection for each position.
			The unused processors stay in reset. At most two run at once. Build your program for the chosen instructions.</p>
		<p>Both cores enter startup code. Core 1 soon enters a low-power wait.
			Once launched, the cores can share working memory called SRAM.
			They can send ordered messages through hardware mailboxes, for example “reading ready” and “slot free”.
			A hardware lock can also give one core at a time access to shared data.</p>
		<a class="underline" href={datasheet} target="_blank" rel="noreferrer">RP2350 datasheet · §§3.1.5, 3.9 and 5.2</a>
	</details>
</div>

<style>
	span.grid { background-color: var(--muted); }
	span.past { background-color: #24466b; color: white; }
	span.now { background-color: #ff994d; color: #101f33; }
	.idle { background-image: repeating-linear-gradient(135deg, transparent 0 4px, #8091a555 4px 6px); }
</style>
