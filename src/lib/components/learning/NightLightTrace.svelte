<script lang="ts">
	import Sun from '@lucide/svelte/icons/sun';
	import Memory from '@lucide/svelte/icons/memory-stick';
	import Cpu from '@lucide/svelte/icons/cpu';
	import Lamp from '@lucide/svelte/icons/lamp';
	import Arrow from '@lucide/svelte/icons/arrow-right';
	import { roomLimits } from '$lib/learning/activities';
	import { ledColor, trySettings } from '$lib/learning/howItWorks';
	import type { CycleRecording } from '$lib/sim/virtualBus';
	import HowItWorks from '../HowItWorks.svelte';
	import ChipExplorer from '../guides/ChipExplorer.svelte';
	import FollowCode from '../editor/FollowCode.svelte';
	import { Button } from '../ui/button';

	let { cycle, challenge }: { cycle: CycleRecording; challenge: boolean } = $props();
	let reading = $derived(cycle.result.sample!.lux!);
	let limit = $derived(cycle.config.luxDarkThreshold);
	let led = $derived(ledColor(cycle));
	let dark = $derived(cycle.result.decision.rule === 'dark');
	let selected = $state(2);
	let prediction = $state<number>();
	let trial = $derived(prediction ? trySettings(cycle, 250, prediction) : null);
	let stages = $derived([
		{ icon: Sun, name: 'Light sensor', value: reading + ' lux',
			text: 'The sensor measures light. The board asks for the reading over two shared wires called I²C.' },
		{ icon: Memory, name: 'Memory', value: String(reading),
			text: 'Imagine a space in working memory that holds brightness. The next reading replaces ' + reading + '.' },
		{ icon: Cpu, name: 'Processor', value: reading + ' < ' + limit + '?',
			text: dark ? 'Yes. The reading is below your limit, so the program turns the night light on.'
				: 'No. The reading is at or above your limit, so the lamp stays on standby.' },
		{ icon: Lamp, name: 'Color LED', value: led.name,
			text: 'The board sends the color to the LED. The program waits ' + cycle.config.pollIntervalMs + ' milliseconds before checking again.' }
	]);
</script>

<section class="my-4 space-y-3 rounded-2xl bg-[#141c2b] p-4 text-slate-50 sm:p-5" aria-label="Live night light">
	<h3 class="font-semibold">How did the board choose {led.name.toLowerCase()}?</h3>
	<div class="grid grid-cols-2 items-stretch gap-2 sm:grid-cols-4">
		{#each stages as stage, i}
			{@const Icon = stage.icon}
			<button class="relative rounded-xl bg-white/5 p-2 text-left hover:bg-white/10 aria-pressed:bg-amber-400/10 aria-pressed:ring-1 aria-pressed:ring-amber-400 sm:p-3"
				aria-pressed={selected === i} onclick={() => selected = i}>
				<Icon class="mb-2 size-5 text-amber-400" style={i === 3 ? 'color:' + led.hex : ''} />
				{#if i < 3}<Arrow class="absolute top-3 right-3 hidden size-4 text-slate-400 sm:block" />{/if}
				<span class="block text-xs text-slate-300">{i+1} · {stage.name}</span>
				<strong class="mt-1 block text-sm tabular-nums sm:text-base">{stage.value}</strong>
			</button>
		{/each}
	</div>
	<p class="text-sm leading-relaxed text-slate-200">{stages[selected].text}</p>
</section>
<div class="my-3 flex flex-wrap items-center gap-2">
	<HowItWorks label="Show me what happened" />
	{#if cycle.flashedCode}<FollowCode source={cycle.flashedCode} {cycle} />{/if}
</div>
<details class="my-3 text-sm">
	<summary class="w-fit cursor-pointer py-2 font-medium">Look inside the chip</summary>
	<p class="mb-3">Find the memory that holds the reading and the processor that compares it with your limit.</p>
	<ChipExplorer />
</details>
{#if challenge}
	<fieldset class="my-4 space-y-3 rounded-xl bg-muted/60 p-4 text-sm">
		<legend class="font-semibold">Try a prediction</legend>
		<p>At 250 lux, which limit would turn the lamp purple? Test both settings without changing your project.</p>
		<div class="flex flex-wrap gap-2">
			{#each roomLimits as value}
				<Button variant="outline" aria-pressed={prediction === value} onclick={() => prediction = value}>{value} lux</Button>
			{/each}
		</div>
		<div role="status">
			{#if trial}
				{@const on = trial.result.decision.rule === 'dark'}
				<strong>{ledColor(trial).name} LED.</strong> The sensor reads {trial.result.sample?.lux} lux.
				{#if on}That’s below {prediction} lux, so the lamp comes on earlier as daylight fades.
				{:else}That’s above {prediction} lux. Try a higher limit to turn the lamp on sooner.{/if}
			{/if}
		</div>
	</fieldset>
{/if}
