<script lang="ts">
	import MessageDialog from './learning/MessageDialog.svelte';
	import GlossaryTerm from './GlossaryTerm.svelte';
	import { engine } from '$lib/sim/engine.svelte';
	import { formatHexBytes } from '$lib/sim/metrics';
	import type { I2CTransaction } from '$lib/sim/types';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import CableIcon from '@lucide/svelte/icons/cable';
	import PauseIcon from '@lucide/svelte/icons/pause';
	import PlayIcon from '@lucide/svelte/icons/play';
	import HelpCircleIcon from '@lucide/svelte/icons/circle-help';

	type I2CFilter = 'all' | 'nack' | 'bh1750' | 'bme280';

	let viewer: MessageDialog;
	let activeFilter = $state<I2CFilter>('all');
	let frozen = $state(false);
	let frozenSnapshot = $state<I2CTransaction[]>([]);
	let showGuide = $state(false);

	let sourceFrames = $derived(frozen ? frozenSnapshot : engine.i2cLog);

	let nackCount = $derived(sourceFrames.filter((t) => !t.ack).length);
	let bhCount = $derived(sourceFrames.filter((t) => t.deviceName === 'BH1750').length);
	let bmeCount = $derived(sourceFrames.filter((t) => t.deviceName === 'BME280').length);

	let filteredFrames = $derived(
		sourceFrames.filter((tx) => {
			if (activeFilter === 'all') return true;
			if (activeFilter === 'nack') return !tx.ack;
			if (activeFilter === 'bh1750') return tx.deviceName === 'BH1750';
			return tx.deviceName === 'BME280';
		})
	);

	function toggleFreeze() {
		if (!frozen) {
			frozenSnapshot = [...engine.i2cLog];
			frozen = true;
		} else {
			frozen = false;
			frozenSnapshot = [];
		}
	}

	function clearAll() {
		engine.clearI2CLog();
		if (frozen) {
			frozenSnapshot = [];
		}
	}

	function dirBadgeClass(dir: string): string {
		const key = dir.replace('+', '');
		if (key === 'W') {
			return 'border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300';
		}
		if (key === 'R') {
			return 'border-sky-500/35 bg-sky-500/15 text-sky-700 dark:text-sky-300';
		}
		return 'border-purple-500/35 bg-purple-500/15 text-purple-700 dark:text-purple-300';
	}
</script>

<MessageDialog bind:this={viewer} />
<div class="flex h-full min-h-[540px] flex-1 flex-col">
	<!-- Top Toolbar: Bus Spec + Filters + Freeze / Guide / Clear -->
	<div
		class="flex flex-wrap items-center justify-between gap-2.5 border-b border-border bg-muted/25 px-3.5 py-2.5"
	>
		<div class="flex flex-wrap items-center gap-2">
			<Badge
				variant="outline"
				class="border-sky-500/35 bg-sky-500/10 font-mono text-[11px] text-sky-700 dark:text-sky-300"
			>
				I2C1 · GP2 (SDA) / GP3 (SCL)
			</Badge>
			<span class="hidden font-mono text-xs text-muted-foreground sm:inline">
				100 kHz
			</span>
			{#if frozen}
				<Badge
					variant="outline"
					class="border-amber-500/45 bg-amber-500/15 font-mono text-[10px] font-semibold text-amber-800 dark:text-amber-300"
				>
					CAPTURE FROZEN
				</Badge>
			{/if}

			<!-- Filter Pills -->
			<div class="flex flex-wrap items-center gap-1">
				<button
					type="button"
					onclick={() => (activeFilter = 'all')}
					class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-all {activeFilter ===
					'all'
						? 'border-foreground/25 bg-foreground text-background'
						: 'border-border bg-card text-muted-foreground hover:text-foreground'}"
				>
					<span>All</span>
					<span class="font-mono text-[10px] opacity-75">{sourceFrames.length}</span>
				</button>

				<button
					type="button"
					onclick={() => (activeFilter = 'nack')}
					class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-all {activeFilter ===
					'nack'
						? 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
						: 'border-border bg-card text-muted-foreground hover:text-foreground'}"
				>
					<span class="size-1.5 rounded-full bg-rose-500"></span>
					<span>NACK</span>
					<span class="font-mono text-[10px] opacity-75">{nackCount}</span>
				</button>

				<button
					type="button"
					onclick={() => (activeFilter = 'bh1750')}
					class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-all {activeFilter ===
					'bh1750'
						? 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300'
						: 'border-border bg-card text-muted-foreground hover:text-foreground'}"
				>
					<span class="size-1.5 rounded-full bg-amber-500"></span>
					<span>BH1750</span>
					<span class="font-mono text-[10px] opacity-75">{bhCount}</span>
				</button>

				<button
					type="button"
					onclick={() => (activeFilter = 'bme280')}
					class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-all {activeFilter ===
					'bme280'
						? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
						: 'border-border bg-card text-muted-foreground hover:text-foreground'}"
				>
					<span class="size-1.5 rounded-full bg-emerald-500"></span>
					<span>BME280</span>
					<span class="font-mono text-[10px] opacity-75">{bmeCount}</span>
				</button>
			</div>
		</div>

		<div class="flex items-center gap-1.5">
			<Button
				variant={frozen ? 'secondary' : 'outline'}
				size="xs"
				onclick={toggleFreeze}
				aria-pressed={frozen}
				class={frozen
					? 'border-amber-500/45 bg-amber-500/15 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300'
					: ''}
			>
				{#if frozen}
					<PlayIcon class="size-3" />
					<span>Resume</span>
				{:else}
					<PauseIcon class="size-3" />
					<span>Freeze</span>
				{/if}
			</Button>

			<Button
				variant={showGuide ? 'secondary' : 'ghost'}
				size="xs"
				onclick={() => (showGuide = !showGuide)}
				aria-expanded={showGuide}
			>
				<HelpCircleIcon class="size-3" />
				<span>Guide</span>
			</Button>

			<Button variant="outline" size="xs" onclick={clearAll}>
				<Trash2Icon class="size-3" />
				<span>Clear</span>
			</Button>
		</div>
	</div>

	<div class="flex flex-wrap items-center gap-2 border-b px-3 py-2 text-sm">
		<Button variant="outline" size="sm" aria-haspopup="dialog" disabled={!filteredFrames.length}
			onclick={() => viewer.inspect(filteredFrames[0])}>Inspect latest message</Button>
		<span class="text-muted-foreground">Select an address below to follow its bytes on the wires.</span>
	</div>

	<!-- Collapsible Plain-English Explanation Strip -->
	{#if showGuide}
		<div
			class="flex flex-col gap-2.5 border-b border-border bg-gradient-to-r from-sky-500/8 via-muted/25 to-purple-500/8 px-4 py-3"
		>
			<div class="flex items-start gap-2.5">
				<span
					class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-sky-500/35 bg-sky-500/15 text-sky-700 dark:text-sky-300"
				>
					<CableIcon class="size-4" />
				</span>
				<div class="min-w-0 flex-1 space-y-1.5">
					<div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
						<span class="font-bold text-foreground">What is the I2C1 Bus?</span>
						<span class="text-muted-foreground">
							Follow messages on the two <GlossaryTerm term="stemma" /> signal wires
							(<strong class="font-semibold text-sky-600 dark:text-sky-400">Blue <GlossaryTerm term="sda" /> = Data</strong>,
							<strong class="font-semibold text-amber-600 dark:text-amber-400">Yellow <GlossaryTerm term="scl" /> = Clock</strong>)
							between the board and its sensors.
						</span>
					</div>

					<div class="grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2 lg:grid-cols-4">
						<div class="rounded-lg border border-border/70 bg-card/80 px-2.5 py-1.5 text-muted-foreground">
							<span class="font-mono font-bold text-amber-700 dark:text-amber-300">Addr</span>
							— <GlossaryTerm term="address" /> (<code class="font-mono text-foreground">0x23</code> Lux, <code class="font-mono text-foreground">0x76</code> Env)
						</div>
						<div class="rounded-lg border border-border/70 bg-card/80 px-2.5 py-1.5 text-muted-foreground">
							<span class="font-mono font-bold text-sky-700 dark:text-sky-300">Dir</span>
							— <strong class="text-foreground">W</strong> write, <strong class="text-foreground">R</strong> read, <strong class="text-foreground">W+R</strong> ask &amp; read
						</div>
						<div class="rounded-lg border border-border/70 bg-card/80 px-2.5 py-1.5 text-muted-foreground">
							<span class="font-mono font-bold text-emerald-700 dark:text-emerald-300">TX / RX</span>
							— Sent and received <GlossaryTerm term="byte" label="bytes" /> in <GlossaryTerm term="hex" label="hex" />
						</div>
						<div class="rounded-lg border border-border/70 bg-card/80 px-2.5 py-1.5 text-muted-foreground">
							<span class="font-mono font-bold text-emerald-700 dark:text-emerald-300"><GlossaryTerm term="ack" /></span> /
							<span class="font-mono font-bold text-rose-700 dark:text-rose-300"><GlossaryTerm term="nack" /></span>
							— Did the device answer its address?
						</div>
					</div>
				</div>
			</div>
		</div>
	{/if}

	<div class="max-h-[520px] flex-1 overflow-auto bg-background/50 dark:bg-zinc-950/60">
		<Table.Root class="text-xs">
			<Table.Header class="sticky top-0 z-10 bg-muted/95 backdrop-blur-xs">
				<Table.Row>
					<Table.Head class="h-8 text-[11px] uppercase tracking-wider">Time</Table.Head>
					<Table.Head class="h-8 text-[11px] uppercase tracking-wider">Addr</Table.Head>
					<Table.Head class="h-8 text-[11px] uppercase tracking-wider">Dir</Table.Head>
					<Table.Head class="h-8 text-[11px] uppercase tracking-wider">TX Bytes</Table.Head>
					<Table.Head class="h-8 text-[11px] uppercase tracking-wider">RX Bytes</Table.Head>
					<Table.Head class="h-8 text-[11px] uppercase tracking-wider">ACK</Table.Head>
					<Table.Head class="h-8 text-[11px] uppercase tracking-wider">Description</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if filteredFrames.length === 0}
					<Table.Row>
						<Table.Cell colspan={7} class="py-10 text-center text-muted-foreground">
							{sourceFrames.length === 0
								? 'No I2C1 transactions captured yet.'
								: 'No I2C1 transactions match this filter.'}
						</Table.Cell>
					</Table.Row>
				{:else}
					{#each filteredFrames as tx (tx.id)}
						<Table.Row class={!tx.ack ? 'bg-destructive/10 hover:bg-destructive/15' : ''}>
							<Table.Cell class="whitespace-nowrap py-1.5 font-mono text-muted-foreground tabular-nums">
								+{(tx.timestampMs / 1000).toFixed(2)}s
							</Table.Cell>
							<Table.Cell class="whitespace-nowrap py-1.5 font-mono">
								<button class="min-h-8 font-semibold text-amber-700 underline underline-offset-4 dark:text-amber-300"
									aria-haspopup="dialog" aria-label="Inspect message {tx.id} at 0x{tx.address.toString(16)}"
									onclick={() => viewer.inspect(tx)}>0x{tx.address.toString(16).toUpperCase().padStart(2, '0')}</button>
								<span class="ml-1.5 text-[11px] text-muted-foreground">
									{tx.deviceName}
								</span>
							</Table.Cell>
							<Table.Cell class="py-1.5">
								<Badge
									variant="outline"
									class="h-4 px-1.5 font-mono text-[10px] font-bold {dirBadgeClass(tx.direction)}"
								>
									{tx.direction}
								</Badge>
							</Table.Cell>
							<Table.Cell class="whitespace-nowrap py-1.5 font-mono">
								{formatHexBytes(tx.txBytes)}
							</Table.Cell>
							<Table.Cell
								class="whitespace-nowrap py-1.5 font-mono text-emerald-700 dark:text-emerald-400"
							>
								{formatHexBytes(tx.rxBytes)}
							</Table.Cell>
							<Table.Cell class="py-1.5">
								<Badge
									variant="outline"
									class="h-4 px-1.5 font-mono text-[10px] font-bold {tx.ack
										? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
										: 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300'}"
								>
									{tx.ack ? 'ACK' : 'NACK'}
								</Badge>
							</Table.Cell>
							<Table.Cell class="py-1.5 text-muted-foreground">{tx.note}</Table.Cell>
						</Table.Row>
					{/each}
				{/if}
			</Table.Body>
		</Table.Root>
	</div>
</div>
