<script lang="ts">
	import { explain } from '$lib/learning/howItWorks';
	import type { CycleRecording } from '$lib/sim/virtualBus';

	let { cycle, preview = false }: { cycle: CycleRecording; preview?: boolean } = $props();
	// Group the recorded messages in the same order as the step-by-step explanation.
	let steps = $derived(explain(cycle, preview ? 'light' : 'bus').filter(s => s.transfer || s.missing));
	let start = $derived(preview ? 950 : 0);
	let decision = $derived(start + steps.length * 570);
</script>

<g class="trace pointer-events-none" aria-hidden="true" fill="none" stroke="#fbbf24" stroke-width="4">
	{#if preview}
		<rect x="14" y="114" width="36" height="62" rx="8" class="ping" />
		<circle cx="538" cy="128" r="34" class="ping" style:animation-delay="510ms" />
	{/if}
	{#each steps as step, i}
		{@const light = (step.transfer?.sensor ?? step.missing) === 'light'}
		{@const delay = start + i * 570}
		{#if step.transfer}
			<circle class="packet" r="7" cy="131" cx="376" fill="white" stroke="#f97316"
				style:--travel={light ? '86px' : '310px'}
				style:animation-delay={delay + 'ms'}
				style:animation-direction={step.transfer.direction === 'reply' ? 'reverse' : 'normal'} />
			{#if step.transfer.direction === 'request'}
				<circle cx={light ? 538 : 772} cy="128" r="32" class="ping" style:animation-delay={delay + 360 + 'ms'} />
			{/if}
		{:else}
			<rect x={light ? 460 : 684} y="60" width={light ? 156 : 176} height="160" rx="16"
				stroke="#fb7185" stroke-dasharray="8 6" class="ping" style:animation-delay={delay + 'ms'} />
		{/if}
	{/each}
	<rect x="162" y="102" width="84" height="84" rx="8" class="ping" style:animation-delay={decision + 'ms'} />
	<circle cx="122" cy="126" r="20" class="ping" style:animation-delay={decision + 360 + 'ms'} />
</g>

<style>
	.trace > * { opacity: 0; }
	@media (prefers-reduced-motion: no-preference) {
		.packet { animation: travel 540ms ease-in-out; }
		.ping { animation: ping var(--motion-confirm) ease-out; }
	}
	@keyframes travel {
		from { translate: 0; }
		15%, 85% { opacity: 1; }
		to { translate: var(--travel); }
	}
	@keyframes ping {
		30% { opacity: 1; }
		to { stroke-width: 8px; }
	}
</style>
