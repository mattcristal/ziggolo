<script lang="ts">
	import type { CycleRecording } from '$lib/sim/virtualBus';
	import { useEngine } from '$lib/sim/context';
	import { docsDialog } from '$lib/stores/docsDialog.svelte';
	import type { FeatherPinSpec } from '$lib/data/featherPinout';
	import type { HardwareDocTopicId } from '$lib/data/hardwareDocs';
	import * as Card from '$lib/components/ui/card/index.js';
	import WorkbenchToolbar from './workbench/WorkbenchToolbar.svelte';
	import WorkbenchCanvas from './workbench/WorkbenchCanvas.svelte';
	import WorkbenchControls from './workbench/WorkbenchControls.svelte';
	import type { WorkbenchProps } from './workbench/workbenchState.svelte';

	let { variant = 'playground', guidedStep, setup }: WorkbenchProps = $props();
	const engine = useEngine();
	let showHotspots = $state(false);
	let trace = $state.raw<CycleRecording | null>(null);
	let canTrace = $derived(!!engine.latestCycle && engine.running);
	let bhMismatch = $derived(engine.bh1750Address !== engine.parsedConfig.bh1750Addr);
	let bmeMismatch = $derived(engine.bme280Address !== engine.parsedConfig.bme280Addr);

	$effect(() => {
		if (!trace) return;
		if (!canTrace) {
			trace = null;
			return;
		}
		const timer = setTimeout(() => trace = null, 3900);
		return () => clearTimeout(timer);
	});

	function openDoc(topic: HardwareDocTopicId, pin?: FeatherPinSpec) {
		const trigger = document.activeElement;
		docsDialog.open(topic, 'overview', trigger instanceof HTMLElement || trigger instanceof SVGElement ? trigger : null, engine, pin);
	}
</script>

<Card.Root class="gap-0 overflow-hidden py-0 {variant === 'playground' ? '' : 'bg-transparent ring-0'}">
	{#if variant === 'playground'}
		<WorkbenchToolbar bind:trace bind:showHotspots {canTrace} />
	{/if}
	<Card.Content class={variant === 'playground' ? 'p-3' : 'p-0'}>
		<WorkbenchCanvas {variant} {guidedStep} {setup} {showHotspots} trace={canTrace ? trace : null}
			{openDoc} {bhMismatch} {bmeMismatch} />
	</Card.Content>
	{#if variant === 'playground'}
		<WorkbenchControls {openDoc} {bhMismatch} {bmeMismatch} />
	{/if}
</Card.Root>
