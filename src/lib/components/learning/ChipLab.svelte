<script lang="ts">
	import { useEngine } from '$lib/sim/context';
	import { intervals, measuredGap, programWithLimit, roomLimits, setIntervalMs } from '$lib/learning/activities';
	import { colors, runTurn, transfer, type Lab, type Outcome } from '$lib/learning/labs';
	import { ledColor } from '$lib/learning/howItWorks';
	import { Button } from '../ui/button';
	import MemoryLab from './MemoryLab.svelte';
	import CyclePlayer from './CyclePlayer.svelte';

	let { lab, outcome = $bindable() }: { lab: Lab; outcome: Outcome } = $props();
	const e = useEngine();
	let cycle = $derived(e.latestCycle);
	let limit = $derived(e.parsedConfig.luxDarkThreshold);
	let ms = $derived(e.parsedConfig.pollIntervalMs);
	let gap = $derived(measuredGap(e));
	let lux = $derived(e.latest?.lux);
	let changed = $derived(e.history.some(sample => sample.led !== e.latest?.led));

	function light(value: number) {
		e.env.lux = value;
		if (lab !== 'nightfall') e.sampleEnvironment();
	}
</script>

{#if lab === 'memory'}
	<MemoryLab guided bind:counter={outcome.counter} />
{:else if (lab === 'processor' || lab === 'signal') && cycle}
	<CyclePlayer base={cycle} initialTopic={lab === 'processor' ? 'processor' : 'light'} guided bind:index={outcome.index} />
{:else}
	<section class="my-4 max-w-2xl space-y-4 rounded-2xl bg-muted/60 p-4 text-sm sm:p-6">
		{#if lab === 'pause'}
			<div class="flex flex-wrap items-center gap-3 font-medium">
				<span class="size-5 rounded-full {e.redLedOn ? 'bg-red-500 shadow-[0_0_14px_#ef4444]' : 'bg-slate-500'}"></span>
				Red LED · {e.redLedOn ? 'On' : 'Off'} · {e.usbConnected ? 'Powered' : 'No power'} · {e.firmwareStatus}
			</div>
			<Button disabled={e.running && !changed} onclick={() => e.toggleRunPause()}>
				{!e.usbConnected ? 'Start program' : e.running ? 'Pause program' : 'Resume program'}
			</Button>
		{:else if lab === 'cores' || lab === 'helpers'}
			<p class="font-semibold text-amber-800 dark:text-amber-300">Conceptual demonstration · Each turn illustrates work, without simulating chip timing.</p>
			{#if lab === 'cores'}
				<div class="grid gap-3 sm:grid-cols-2" aria-live="polite">
					{#each [['Core 0', 'Readings', outcome.readings], ['Core 1', 'Frames', outcome.frames]] as [core, task, count]}
						<div class="rounded-xl bg-[#141c2b] p-4 text-white">
							<strong>{core}</strong> · {task} {count}
							<div class="mt-3 flex gap-2" aria-hidden="true">
								{#each [1,2] as turn}<span class="h-2 flex-1 rounded-full {Number(count) >= turn ? 'bg-orange-400' : 'bg-slate-600'}"></span>{/each}
							</div>
						</div>
					{/each}
				</div>
				<Button disabled={outcome.frames >= 2} onclick={() => runTurn(outcome, outcome.frames > 0)}>
					{outcome.frames ? 'Pause Core 0 and advance' : 'Run both cores'}
				</Button>
			{:else}
				<div class="space-y-2" aria-live="polite">
					<p>DMA · {outcome.transferred} of {colors.length} colors transferred from memory</p>
					<p>PIO · {outcome.sent} colors sent to the strip</p>
					<div class="flex flex-wrap gap-2 rounded-xl bg-[#141c2b] p-4 text-white">
						{#each colors as color, i}
							<span class="flex items-center gap-2"><span class="size-4 rounded-full" style:background={i < outcome.sent ? ['#fb923c','#34d399','#a78bfa'][i] : '#475569'}></span>{i < outcome.sent ? color : 'Off'}</span>
						{/each}
					</div>
					<p>Core · {outcome.checked ? 'Button checked' : outcome.transferred ? 'Free to check the button' : 'Ready to set up helpers'}</p>
				</div>
				<Button disabled={outcome.checked} onclick={() => transfer(outcome)}>
					{!outcome.transferred ? 'Start transfer' : outcome.transferred < colors.length ? 'Advance transfer' : 'Check button and send last color'}
				</Button>
			{/if}
		{:else}
			{#if lab === 'interval' || lab === 'blink'}
				{#if lab === 'blink'}
					<div class="flex items-center gap-3 rounded-xl bg-[#141c2b] p-5 text-white">
						<span class="size-6 rounded-full {e.redLedOn ? 'bg-red-500 shadow-[0_0_20px_#ef4444]' : 'bg-slate-600'}"></span>
						Red LED · {e.redLedOn ? 'On' : 'Off'} · {8000 / ms} switches in 8 seconds
					</div>
				{:else}
					<p>Program checks every <strong>{ms} ms</strong> · {8000 / ms} checks in 8 seconds</p>
				{/if}
				<div class="flex flex-wrap gap-2">
					{#each intervals as value}
						<Button variant="outline" aria-pressed={ms === value} onclick={() => setIntervalMs(e, value)}>{value} ms</Button>
					{/each}
				</div>
				<p class="tabular-nums">Last measured gap · {gap == null ? 'Waiting for next reading…' : gap + ' ms'}</p>
			{:else if lab === 'store'}
				<Button onclick={() => { e.sampleEnvironment(); outcome.brightness = e.latest?.lux ?? null; }}>Read and store brightness</Button>
				{#if outcome.brightness != null}<code class="block">const brightness = {outcome.brightness};</code>{/if}
			{:else if lab === 'limit'}
				<div class="flex flex-wrap gap-2">
					{#each roomLimits as value}
						<Button variant="outline" aria-pressed={limit === value} onclick={() => e.loadLesson(programWithLimit(value))}>Below {value} lux</Button>
					{/each}
				</div>
			{:else}
				<label class="block font-medium">Room brightness · {e.env.lux} lux
					<input type="range" min="0" max="1000" step="10" value={e.env.lux}
						class="block h-11 w-full accent-orange-600" oninput={event => light(event.currentTarget.valueAsNumber)} />
				</label>
				{#if lab === 'nightfall'}
					<p>Checking every {ms} ms · {cycle?.result.sampled.lux === e.env.lux ? 'Reading updated' : 'Waiting for next check…'}</p>
				{:else}
					<div class="flex flex-wrap gap-2">
						{#each [70,80,90] as value}
							<Button variant="outline" aria-pressed={e.env.lux === value} onclick={() => light(value)}>{value} lux</Button>
						{/each}
					</div>
				{/if}
			{/if}
			{#if cycle && lux != null && !['store','interval'].includes(lab)}
				{@const led = ledColor(cycle)}
				<div class="flex flex-wrap items-center gap-3 rounded-xl bg-[#141c2b] p-4 text-white" aria-live="polite">
					<span>Brightness · {lux} lux</span>
					<code>{lux} &lt; {limit} → {lux < limit ? 'True' : 'False'}</code>
					<span class="flex items-center gap-2"><span class="size-4 rounded-full" style:background={led.hex}></span>{led.name} LED</span>
				</div>
			{/if}
		{/if}
	</section>
{/if}
