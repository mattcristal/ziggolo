<script lang="ts">
	import Board from '@lucide/svelte/icons/circuit-board';
	import Server from '@lucide/svelte/icons/server';
	import Monitor from '@lucide/svelte/icons/monitor';
	import Smartphone from '@lucide/svelte/icons/smartphone';
	import Send from '@lucide/svelte/icons/send';
	import { useEngine } from '$lib/sim/context';
	import { humidityTopic, publishTemperature, temperatureTopic, type MqttSession } from '$lib/learning/mqtt';
	import { Button } from '../ui/button';

	let { session = $bindable() }: { session: MqttSession } = $props();
	const engine = useEngine();
	let reading = $derived(engine.latest?.temp_c);
	let live = $derived(reading == null ? 'Waiting…' : reading.toFixed(1) + ' °C');
	let last = $derived(session.dashboard);
	let both = $derived(!!last && last.number === session.phone?.number);
	let guidance = $derived.by(() => {
		if (!last) return 'Choose a room temperature and publish your first reading.';
		if (session.compared) return 'Try another subscription, or continue to explain what happened.';
		if (!session.phone) return session.phoneTopic === temperatureTopic
			? 'The phone is listening. Publish again to send a new message to both devices.'
			: 'Subscribe the phone to temperature so it can get the next reading too.';
		if (session.phoneTopic !== humidityTopic) return 'Switch the phone to humidity to see which display still gets temperature updates.';
		if (live === session.phone.payload) return 'Change the room temperature so you can spot the difference between readings.';
		return 'Publish the new temperature. Watch which display changes.';
	});
</script>

<section aria-label="Simulated MQTT network" class="grid items-center gap-5 rounded-2xl bg-muted/60 p-3 text-sm sm:p-5 md:grid-cols-[2fr_3fr] md:gap-7">
	<div class="min-w-0 space-y-4">
		<label class="block font-medium">
			Room temperature <span class="float-right tabular-nums">{live}</span>
			<input type="range" min="10" max="40" step="0.1" value={engine.env.tempC}
				aria-valuetext={live} class="block h-10 w-full accent-orange-600"
				oninput={event => {
					engine.env.tempC = event.currentTarget.valueAsNumber;
					engine.sampleEnvironment();
				}} />
		</label>
		<label class="block font-medium">
			Phone subscription
			<select class="mt-1.5 block min-h-11 w-full rounded-lg border bg-background px-2 font-normal disabled:opacity-70"
				disabled={!last} bind:value={session.phoneTopic}>
				<option value="">No subscription</option>
				<option value={temperatureTopic}>{temperatureTopic}</option>
				<option value={humidityTopic}>{humidityTopic}</option>
			</select>
		</label>
		<p role="status" class="min-h-12 leading-relaxed">{guidance}</p>
		<Button class="min-h-11 w-full {session.compared ? '' : 'ziggolo-primary'}" variant={session.compared ? 'outline' : 'default'}
			disabled={reading == null} onclick={() => publishTemperature(session, engine.latest)}>
			<Send aria-hidden="true" /> Publish temperature
		</Button>
	</div>
	<div class="min-w-0 rounded-xl bg-[#141c2b] p-3 text-center text-slate-50 tabular-nums sm:p-5">
		<div class="flex flex-wrap items-center justify-center gap-2 font-semibold">
			<Board class="size-5 text-amber-400" aria-hidden="true" /> Room monitor
			<span class="text-amber-400">{live}</span>
		</div>
		<code class="mt-1 block text-xs text-slate-300">{temperatureTopic}</code>
		{#key last?.number}
			<svg aria-hidden="true" class="mx-auto h-8 w-3" viewBox="0 0 12 32">
				<path d="M6 0V32" stroke="#64748b" stroke-width="2" />
				{#if last}<path class="packet" pathLength="100" d="M6 0V32" />{/if}
			</svg>
			<div class="mx-auto flex w-fit items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 font-semibold text-slate-950">
				<Server class="size-4" aria-hidden="true" /> MQTT broker
			</div>
			<svg aria-hidden="true" class="h-10 w-full" viewBox="0 0 400 40" preserveAspectRatio="none" fill="none">
				{#each ['M200 0V12Q200 20 192 20H108Q100 20 100 28V40', 'M200 0V12Q200 20 208 20H292Q300 20 300 28V40'] as path, i}
					<path d={path} stroke="#64748b" stroke-width="2" vector-effect="non-scaling-stroke" />
					{#if last && (i === 0 || both)}
						<path d={path} class="packet delivery" pathLength="100" />
					{/if}
				{/each}
			</svg>
		{/key}
		<div class="grid grid-cols-2 gap-2">
			{#each [{ name: 'Dashboard', icon: Monitor, message: last }, { name: 'Phone', icon: Smartphone, message: session.phone }] as device}
				<div class="rounded-lg bg-white/10 py-3">
					<p class="flex items-center justify-center gap-1 font-medium">
						<device.icon class="size-4" aria-hidden="true" /> {device.name}
					</p>
					<p class="my-1 text-xl font-semibold">{device.message?.payload ?? '—'}</p>
					<p class="text-xs text-slate-300">{device.message ? 'Message ' + device.message.number : 'Waiting'}</p>
				</div>
			{/each}
		</div>
		<p role="status" class="mt-3 text-sm text-slate-200">
			{#if last}
				Message {last.number} · {last.payload} reached {both ? 'both displays' : 'only the dashboard'}.
			{:else}
				The dashboard follows temperature.
			{/if}
		</p>
	</div>
</section>

<style>
	.packet {
		stroke: #fbbf24;
		stroke-width: 4;
		stroke-linecap: round;
	}
	@media (prefers-reduced-motion: no-preference) {
		.packet {
			stroke-dasharray: 14 120;
			animation: travel 300ms linear both;
		}
		.delivery {
			animation-duration: 500ms;
			animation-delay: 300ms;
		}
	}
	@keyframes travel {
		from { stroke-dashoffset: 16; }
		to { stroke-dashoffset: -104; }
	}
</style>
