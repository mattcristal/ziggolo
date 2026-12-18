<script lang="ts">
	import { provideEngine } from '$lib/sim/context';
	import { ZiggoloEngine } from '$lib/sim/engine.svelte';
	import CircuitBoardIcon from '@lucide/svelte/icons/circuit-board';
	import WorkbenchCanvas from './workbench/WorkbenchCanvas.svelte';

	// A single deterministic reading keeps the preview independent of the live board.
	const preview = provideEngine(new ZiggoloEngine(true));
	preview.env.noiseEnabled = false;
	preview.beginLightExperiment();
</script>

<figure class="overflow-hidden rounded-2xl bg-[#141c2b] text-[#e2e8f0] shadow-[0_16px_50px_-25px_#0f172a90] ring-1 ring-white/10 sm:rounded-3xl">
	<figcaption class="flex items-center gap-2.5 px-4 pt-4 pb-3.5 text-sm font-medium sm:px-6 sm:pt-6 sm:pb-5">
		<CircuitBoardIcon class="size-5 text-amber-400" aria-hidden="true" />
		Virtual workbench preview
	</figcaption>
	<div class="mx-3 overflow-hidden rounded-xl bg-[#0c1320] py-3 ring-1 ring-white/8 [--bench-grid:#94a3b81c] [--bench-mat:#0c1320] sm:mx-5 sm:py-6" inert>
		<WorkbenchCanvas variant="preview" />
	</div>
	<dl class="grid grid-cols-3 gap-1 px-4 py-4 sm:gap-4 sm:px-6 sm:py-6">
		<div>
			<dt class="text-xs font-medium sm:text-sm">Board</dt>
			<dd class="mt-1 text-[11px] text-slate-400 sm:text-xs">Feather RP2350</dd>
		</div>
		<div>
			<dt class="text-xs font-medium sm:text-sm">Light sensor</dt>
			<dd class="mt-1 text-[11px] text-slate-400 sm:text-xs">BH1750</dd>
		</div>
		<div>
			<dt class="text-xs font-medium sm:text-sm">Weather sensor</dt>
			<dd class="mt-1 text-[11px] text-slate-400 sm:text-xs">BME280</dd>
		</div>
	</dl>
</figure>
