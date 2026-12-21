<script lang="ts">
	import { provideEngine } from '$lib/sim/context';
	import { ZiggoloEngine } from '$lib/sim/engine.svelte';
	import WorkbenchCanvas from './workbench/WorkbenchCanvas.svelte';

	// A single deterministic reading keeps the preview independent of the live board.
	const preview = provideEngine(new ZiggoloEngine(true));
	preview.env.noiseEnabled = false;
	preview.beginLightExperiment();
</script>

<WorkbenchCanvas variant="preview" />
