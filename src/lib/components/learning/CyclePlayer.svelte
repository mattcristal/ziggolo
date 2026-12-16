<script lang="ts">
	import { untrack } from 'svelte';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import Previous from '@lucide/svelte/icons/chevron-left';
	import Next from '@lucide/svelte/icons/chevron-right';
	import Restart from '@lucide/svelte/icons/rotate-ccw';
	import { Button } from '../ui/button';
	import ChipMap from '../guides/ChipMap.svelte';
	import { parts } from '$lib/data/rp2350';
	import { address, processorReplay, explain, ledColor, roomValue, trialCycle, type Topic } from '$lib/learning/howItWorks';
	import type { CycleRecording, SampledEnvironment } from '$lib/sim/virtualBus';
	import { formatHexBytes } from '$lib/sim/metrics';
	import { GUIDED_LIGHT_PRESETS, LIGHT_SLIDER_MAX, luxToSlider, sliderToLux } from '$lib/data/lightEnvironment';
	import BusMessage from './BusMessage.svelte';
	import MeasurementGrid from './MeasurementGrid.svelte';
	import SignalScene from './SignalScene.svelte';

	let { base, initialTopic, guided = false, index = $bindable(0) }: { guided?: boolean; index?: number; base: CycleRecording; initialTopic: Topic } = $props();
	let topic = $state(untrack(() => initialTopic));
	let cycle = $state.raw(untrack(() => base));
	let system = $derived(topic === 'system');
	let processor = $derived(topic === 'processor');
	let replay = $derived(processor ? processorReplay(cycle) : null);
	let steps = $derived(replay?.steps ?? explain(cycle, topic, base.result.sampled.lux));
	let part = $derived(steps[index].part);
	let chosen = $derived(processor && index >= 4);
	let scene: HTMLDivElement;
	let playing = $state(false);
	let delay = $state(4500);
	let end = $derived(index === steps.length - 1);
	let scan = $derived(cycle.result.decision.rule === 'scan');
	let room = $derived(cycle.result.sampled.lux);
	let threshold = $derived(cycle.config.luxDarkThreshold);
	let led = $derived(ledColor(cycle));
	let topics = $derived(scan
		? [['bus', 'Shared wires'], ['processor', 'Processor']] as const
		: [['system', 'Whole system'], ['light', 'Light'], ['weather', 'Weather'], ['bus', 'Shared wires'], ['processor', 'Processor']] as const);
	let prediction = $state('');
	let temperature = $derived(cycle.result.sampled.tempC);
	let comfort = $derived(!cycle.lightOnly && cycle.config.mode === 'comfort');
	let options = $derived(scan || comfort ? ['Green', 'Amber', 'Pink'] : cycle.lightOnly ? ['Purple', 'Green', 'Pink'] : ['Purple', 'Green', 'Red', 'Pink']);
	let connection = $state('recorded');

	function seek(i: number) {
		playing = false;
		index = i;
	}

	function change(lux: number, limit: number, changes: Partial<SampledEnvironment> = {}) {
		if (!Number.isFinite(limit) || limit < 0 || limit > 65535) return;
		seek(0);
		prediction = '';
		const wiring = { ...base.wiring };
		if (connection === 'both') Object.assign(wiring, { cable1Connected: true, cable2Connected: true });
		if (connection === 'unplug') wiring.cable1Connected = false;
		if (connection === 'weather') wiring.cable2Connected = false;
		if (connection === 'address') wiring.bh1750AddrHigh = !base.wiring.bh1750AddrHigh;
		cycle = trialCycle(base, { ...cycle.result.sampled, lux, ...changes }, limit, wiring);
	}

	$effect(() => {
		if (!playing) return;
		if (index === steps.length - 1) {
			playing = false;
			return;
		}
		const timer = setTimeout(() => index++, delay);
		return () => clearTimeout(timer);
	});
</script>

{#if !guided}
	<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap rounded-xl bg-muted p-1">
			{#each topics as [key, name]}
				<button class="min-h-9 rounded-lg px-2 text-sm font-medium aria-pressed:bg-background aria-pressed:shadow-sm sm:px-4"
					aria-pressed={topic === key || (scan && !processor && key === 'bus')} onclick={() => { seek(0); topic = key; }}>{name}</button>
			{/each}
		</div>
		<p class="text-sm font-medium text-muted-foreground">
			{cycle === base ? 'Recorded replay' : 'Trial replay'} · {cycle.lightOnly ? 'Light experiment' : cycle.config.mode}
		</p>
	</div>
{/if}
{#if processor}
	<h3 class="text-xl font-bold tracking-tight">Follow a decision</h3>
	<p class="mb-3 text-sm text-muted-foreground">The simulator supplies the readings and LED result. The chip map illustrates how a program could use memory and a processor. It doesn’t trace individual Arm or RISC-V instructions.</p>
{/if}
<p class="mb-3 text-xs text-muted-foreground">This replay slows down one check. The highlights show the order of events.</p>
<div class="grid items-start gap-5 md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
	<div class="min-w-0 scroll-mt-4" bind:this={scene}>
		{#if part}
			<div inert aria-hidden="true" class="rounded-xl bg-[#0a1629] {system ? 'flex aspect-[704/436] justify-center [&>svg]:h-full' : ''}">
				{#key steps[index]}
					<ChipMap selected={part} detailed={false} replay={{
						led: (replay && index >= 5) || (system && part === 'timers') ? led.hex : undefined,
						reply: replay && index === 1 ? replay.hasReply : undefined
					}} />
				{/key}
			</div>
		{:else}
			{#key cycle}
				<SignalScene {topic} {cycle} stage={steps[index]} {playing} />
			{/key}
		{/if}
		<div class="mt-4 flex flex-wrap items-center gap-1.5">
			<Button variant="outline" size="icon-lg" aria-label="Restart explanation" title="Restart explanation" onclick={() => seek(0)}><Restart /></Button>
			<Button variant="outline" size="icon-lg" aria-label="Previous step" title="Previous step" disabled={!index} onclick={() => seek(index - 1)}><Previous /></Button>
			{#if guided}
				<Button class="ziggolo-primary min-h-11 grow" disabled={end} onclick={() => seek(index + 1)}>Next step <Next /></Button>
			{:else}
				<Button class="ziggolo-primary h-9 grow" aria-label={playing ? 'Pause' : 'Play explanation'} onclick={() => { if (end) index = 0; playing = !playing; }}>
					{#if playing}<Pause /> Pause{:else}<Play /> Play<span class="hidden lg:inline">explanation</span>{/if}
				</Button>
				<Button variant="outline" size="icon-lg" aria-label="Next step" title="Next step" disabled={end} onclick={() => seek(index + 1)}><Next /></Button>
				<select class="h-9 rounded-lg border bg-background px-1 text-sm" aria-label="Playback speed" bind:value={delay}>
					<option value={2250}>2×</option><option value={4500}>1×</option><option value={9000}>0.5×</option><option value={13500}>⅓×</option>
				</select>
			{/if}
		</div>
		<div class="mt-4 min-h-32" aria-live="polite" aria-atomic="true">
			<p class="text-sm font-semibold text-orange-800 dark:text-orange-300">Step {index+1} of {steps.length}{#if part} · {parts[part].label}{/if}</p>
			<h3 class="mt-1 text-xl font-bold tracking-tight">{steps[index].title}</h3>
			<p class="mt-1 text-sm leading-relaxed text-muted-foreground">{steps[index].caption}</p>
		</div>
	</div>
	<div class="min-w-0">
		{#if replay}
			<section class="mb-3 rounded-xl bg-muted/60 p-3 text-sm">
				{#if !guided}
					<label class="flex flex-wrap items-center justify-between gap-2 font-semibold">Predict the LED color
						<select class="h-9 rounded-md border bg-background px-2" bind:value={prediction} disabled={chosen}>
							<option value="">Choose…</option>
							{#each options as option}<option>{option}</option>{/each}
						</select>
					</label>
				{/if}
				<div aria-live="polite">
					{#if index === 0}
						<p class="mt-2 text-muted-foreground">{scan ? 'Watch which devices answer.' : 'Step forward to see the measured values.'}</p>
					{/if}
					<dl class="mt-2 space-y-1">
						{#each replay.facts as fact}
							{#if index >= fact.from}
								<div class="flex flex-wrap justify-between gap-x-2">
									<dt>{fact.label}</dt>
									<dd class="font-mono font-semibold">{fact.value}</dd>
								</div>
							{/if}
						{/each}
					</dl>
					{#if chosen && prediction}
						<p class="mt-2 font-medium">{prediction === led.name ? 'You predicted it!' : 'You predicted ' + prediction + '. The program chose ' + led.name + '.'}</p>
					{/if}
				</div>
			</section>
		{/if}
		{#if system && !scan}
			<div class="mb-4 rounded-xl bg-[#141c2b] p-4 text-sm text-white">
				<MeasurementGrid sample={cycle.result.sample} />
			</div>
		{/if}
		<h3 class="mb-2 font-semibold">{processor ? 'Program steps' : 'Follow the signal'}</h3>
		<ol class="relative space-y-0.5 before:absolute before:inset-y-5 before:left-5 before:border-l">
			{#each steps as step, i}
				<li>
					<button class="relative flex min-h-10 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted aria-current:bg-orange-500/10 aria-current:font-semibold"
						disabled={guided && i > index + 1} aria-current={index === i ? 'step' : undefined} onclick={() => { seek(i); scene.scrollIntoView({ block: 'nearest' }); }}>
						<span class="grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold {index === i ? 'bg-orange-400 text-slate-950' : 'bg-muted text-muted-foreground'}">{i+1}</span>
						{step.title}
						{#if step.focus === 'led' && (!processor || chosen)}<span class="size-3 rounded-full" style:background={led.hex}></span>{/if}
					</button>
				</li>
			{/each}
		</ol>
	</div>
</div>

{#if !guided && (!scan || processor)}
	<section class="mt-4 rounded-xl bg-muted/60 p-4 text-sm">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h3 class="font-semibold">Try a change</h3>
			{#if cycle !== base}
				<button class="underline underline-offset-4" onclick={() => { seek(0); prediction = ''; connection = 'recorded'; cycle = base; }}>Restore recording</button>
			{/if}
		</div>
		<p class="mt-1 text-muted-foreground">Change the replay without changing your simulator or code.</p>
		<div class="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
			{#if !scan}
				<label class="grow font-medium">Change brightness · {roomValue(room)} lux
					<input class="block h-8 w-full accent-orange-600" type="range" min="0" max={LIGHT_SLIDER_MAX}
						aria-valuetext={roomValue(room) + ' lux'} value={luxToSlider(room)} oninput={e => change(sliderToLux(e.currentTarget.valueAsNumber), threshold)} />
				</label>
				<div class="flex flex-wrap gap-1">
					{#each GUIDED_LIGHT_PRESETS as preset}
						<Button variant="outline" size="sm" onclick={() => change(preset.lux, threshold)}>{preset.label}</Button>
					{/each}
				</div>
				{#if !comfort}
					<label class="flex items-center gap-2 font-medium">Threshold (lux)
						<input type="number" min="0" max="65535" step="any" class="h-9 w-24 rounded-md border bg-background px-2"
							value={threshold} oninput={e => change(room, e.currentTarget.valueAsNumber)}
							onchange={e => e.currentTarget.value = String(threshold)} />
					</label>
				{/if}
				{#if (processor || system || topic === 'weather' || topic === 'bus') && !cycle.lightOnly}
					<label class="grow font-medium">Temperature · {roomValue(temperature)} °C
						<input type="range" min="-40" max="85" step="0.1" class="block h-8 w-full accent-orange-600"
							value={temperature} oninput={e => change(room, threshold, { tempC: e.currentTarget.valueAsNumber })} />
					</label>
					{#each [['humPct', 'Humidity', '%', 0, 100], ['pressHpa', 'Pressure', 'hPa', 300, 1100]] as [key, name, unit, min, max]}
						{@const field = key as 'humPct' | 'pressHpa'}
						<label class="grow font-medium">{name} · {roomValue(cycle.result.sampled[field])} {unit}
							<input type="range" {min} {max} class="block h-8 w-full accent-orange-600" value={cycle.result.sampled[field]}
								oninput={e => change(room, threshold, { [field]: e.currentTarget.valueAsNumber })} />
						</label>
					{/each}
				{/if}
			{/if}
			<label class="flex flex-wrap items-center gap-2 font-medium">Connection
				<select class="h-9 max-w-full rounded-md border bg-background px-2" value={connection}
					onchange={e => { connection = e.currentTarget.value; change(room, threshold); }}>
					<option value="recorded">As recorded</option>
					<option value="both">Connect both cables</option>
					<option value="unplug">Unplug both sensors</option>
					<option value="weather">Unplug weather sensor</option>
					{#if !scan}<option value="address">Flip light address switch</option>{/if}
				</select>
			</label>
			<Button variant="outline" onclick={() => { index = 0; playing = true; scene.scrollIntoView({ block: 'start' }); }}>Run again</Button>
		</div>
		{#if cycle !== base && !processor && !scan}
			<p class="mt-2 font-semibold" aria-live="polite">Recorded LED · {ledColor(base).name} → Trial LED · {led.name}</p>
			<p class="mt-1">
				{#if system}
					{steps.at(-3)?.caption} {steps.at(-1)?.caption}
				{:else}
					{#if ['dark', 'default'].includes(cycle.result.decision.rule) && cycle.result.sample?.lux != null}
						{steps.at(-3)?.title}
					{/if}
					{steps.at(-2)?.title}. {steps.at(-2)?.caption}
				{/if}
			</p>
		{/if}
	</section>
{/if}
<details class="mt-4 text-sm" ontoggle={e => { if (e.currentTarget.open) playing = false; }}>
	<summary class="cursor-pointer py-2 font-medium">Read all steps</summary>
	<ol class="list-decimal space-y-3 pl-5">
		{#each steps as step}
			<li><strong>{step.title}</strong><p class="text-muted-foreground">{step.caption}</p></li>
		{/each}
	</ol>
</details>
<details class="text-sm" ontoggle={e => { if (e.currentTarget.open) playing = false; }}>
	<summary class="cursor-pointer py-2 font-medium">Advanced · I2C messages</summary>
	<p>The diagram slows down one cycle and groups events by idea. {#if scan}The board probes addresses for replies.{:else}Both sensors can measure continuously. The board requests their latest values.{/if} On the shared wires, the board sets the timing on SCL and selects an address. SDA carries requests and replies. Here are the simulated messages in order. ACK means an answer, NACK means no acknowledgement.</p>
	<ol class="mt-3 divide-y">
		{#each cycle.result.transactions as tx}
			<li class="py-2">
				<strong>{address(tx.address)} · {tx.note} · {tx.ack ? 'ACK' : 'NACK'}</strong>
				{#if tx.txBytes.length}<p>Board sent <code>{formatHexBytes(tx.txBytes)}</code></p>{/if}
				{#if tx.rxBytes.length}<p>Board received <code>{formatHexBytes(tx.rxBytes)}</code></p>{/if}
				{#key tx}
					<details>
						<summary class="w-fit cursor-pointer py-2 font-semibold">Inspect clock and data</summary>
						<BusMessage {tx} />
					</details>
				{/key}
			</li>
		{/each}
	</ol>
</details>
