<script lang="ts">
	import { ledColor } from '$lib/learning/howItWorks';
	import type { CycleRecording } from '$lib/sim/virtualBus';
	import { useEngine } from '$lib/sim/context';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import AlertTriangleIcon from '@lucide/svelte/icons/triangle-alert';
	import HardDriveUploadIcon from '@lucide/svelte/icons/hard-drive-upload';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';

	const engine = useEngine();
	let { trace = $bindable(), showHotspots = $bindable(), canTrace }: {
		trace: CycleRecording | null;
		showHotspots: boolean;
		canTrace: boolean;
	} = $props();
</script>

<Card.Header
	class="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/35 px-4 py-2.5"
>
	<div class="flex flex-wrap items-center gap-x-2 gap-y-1">
		<Card.Title class="text-sm font-semibold">Virtual hardware</Card.Title>
		<div role="status" class="grid text-xs text-muted-foreground">
			<span class="col-start-1 row-start-1" class:invisible={!!trace}>
				Try the virtual cables and controls, or select a part to learn about it.
			</span>
			{#if trace}
				<p class="motion-enter col-start-1 row-start-1">
					Recorded cycle ·
					{#if trace.result.decision.rule === 'scan'}
						Devices found · {trace.result.decision.count}
					{:else}
						Light {trace.result.sample?.bh1750_ok ? 'replied' : 'did not reply'} ·
						Weather {trace.result.sample?.bme280_ok ? 'replied' : 'did not reply'}
					{/if}
					· {ledColor(trace).name} LED
				</p>
			{/if}
		</div>
	</div>

	<div class="flex flex-wrap items-center gap-1.5">
		<Button variant="outline" size="xs" class="min-w-26" disabled={!canTrace} aria-pressed={!!trace}
			onclick={() => trace = trace ? null : engine.latestCycle}>
			{trace ? 'End trace' : 'Trace last cycle'}
		</Button>
		<Button
			variant={showHotspots ? 'secondary' : 'outline'}
			size="xs"
			onclick={() => (showHotspots = !showHotspots)}
			aria-pressed={showHotspots}
			class={showHotspots
				? 'border-amber-500/45 bg-amber-500/15 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300'
				: ''}
		>
			<SparklesIcon class="size-3" />
			<span>{showHotspots ? 'Hide Hotspots' : 'Show Hotspots'}</span>
		</Button>
	</div>
</Card.Header>

{#if engine.bootloaderMode}
	<div class="border-b border-border px-4 py-2.5">
		<Alert.Root
			class="flex items-center justify-between gap-3 border-sky-500/35 bg-sky-500/10 py-2 text-sky-900 dark:text-sky-200"
		>
			<div class="flex items-center gap-2">
				<HardDriveUploadIcon class="size-4 shrink-0 text-sky-600 dark:text-sky-400" />
				<Alert.Description class="text-xs text-sky-900 dark:text-sky-200">
					Simulated USB bootloader active. Flash &amp; Run restarts the virtual board.
				</Alert.Description>
			</div>
			<Button
				size="xs"
				onclick={() => engine.flashAndRun()}
				class="bg-amber-500 font-semibold text-zinc-950 hover:bg-amber-400"
			>
				<ZapIcon class="size-3" />
				<span>Flash MicroZig UF2</span>
			</Button>
		</Alert.Root>
	</div>
{:else if engine.lastI2CError}
	<div class="border-b border-border px-4 py-2.5">
		<Alert.Root variant="destructive" class="py-2">
			<AlertTriangleIcon class="size-4" />
			<Alert.Title class="text-xs font-semibold">I2C1 Bus Fault</Alert.Title>
			<Alert.Description class="text-xs">{engine.lastI2CError}</Alert.Description>
		</Alert.Root>
	</div>
{/if}
