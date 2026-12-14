<script lang="ts">
	import { engine } from '$lib/sim/engine.svelte';
	import { formatHexBytes } from '$lib/sim/metrics';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import CableIcon from '@lucide/svelte/icons/cable';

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

<div class="flex h-full min-h-[460px] flex-col">
	<div
		class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/25 px-3.5 py-2"
	>
		<div class="flex flex-wrap items-center gap-2">
			<Badge
				variant="outline"
				class="border-sky-500/35 bg-sky-500/10 font-mono text-[11px] text-sky-700 dark:text-sky-300"
			>
				I2C1 · GP2 (SDA) / GP3 (SCL)
			</Badge>
			<span class="font-mono text-xs text-muted-foreground">
				100 kHz Standard Mode · {engine.i2cLog.length} frames
			</span>
		</div>
		<Button variant="outline" size="xs" onclick={() => engine.clearI2CLog()}>
			<Trash2Icon class="size-3" />
			<span>Clear Frames</span>
		</Button>
	</div>

	<!-- Plain-English Explanation Strip -->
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
						A microscope on the two STEMMA QT signal wires
						(<strong class="font-semibold text-sky-600 dark:text-sky-400">Blue SDA = Data</strong>,
						<strong class="font-semibold text-amber-600 dark:text-amber-400">Yellow SCL = Clock</strong>)
						watching the RP2350 and sensors talk in raw hex.
					</span>
				</div>

				<div class="grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2 lg:grid-cols-4">
					<div class="rounded-lg border border-border/70 bg-card/80 px-2.5 py-1.5 text-muted-foreground">
						<span class="font-mono font-bold text-amber-700 dark:text-amber-300">Addr</span>
						— Chip mailbox (<code class="font-mono text-foreground">0x23</code> Lux, <code class="font-mono text-foreground">0x76</code> Env)
					</div>
					<div class="rounded-lg border border-border/70 bg-card/80 px-2.5 py-1.5 text-muted-foreground">
						<span class="font-mono font-bold text-sky-700 dark:text-sky-300">Dir</span>
						— <strong class="text-foreground">W</strong> write, <strong class="text-foreground">R</strong> read, <strong class="text-foreground">W+R</strong> ask &amp; read
					</div>
					<div class="rounded-lg border border-border/70 bg-card/80 px-2.5 py-1.5 text-muted-foreground">
						<span class="font-mono font-bold text-emerald-700 dark:text-emerald-300">TX / RX</span>
						— Exact raw hex bytes sent &amp; received
					</div>
					<div class="rounded-lg border border-border/70 bg-card/80 px-2.5 py-1.5 text-muted-foreground">
						<span class="font-mono font-bold text-emerald-700 dark:text-emerald-300">ACK</span> /
						<span class="font-mono font-bold text-rose-700 dark:text-rose-300">NACK</span>
						— "Got it!" vs. unplugged or wrong address
					</div>
				</div>
			</div>
		</div>
	</div>

	<div class="max-h-[430px] flex-1 overflow-auto bg-background/50 dark:bg-zinc-950/60">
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
				{#if engine.i2cLog.length === 0}
					<Table.Row>
						<Table.Cell colspan={7} class="py-10 text-center text-muted-foreground">
							No I2C1 transactions captured yet.
						</Table.Cell>
					</Table.Row>
				{:else}
					{#each engine.i2cLog as tx (tx.id)}
						<Table.Row class={!tx.ack ? 'bg-destructive/10 hover:bg-destructive/15' : ''}>
							<Table.Cell class="whitespace-nowrap py-1.5 font-mono text-muted-foreground">
								+{(tx.timestampMs / 1000).toFixed(2)}s
							</Table.Cell>
							<Table.Cell class="whitespace-nowrap py-1.5 font-mono">
								<span class="font-semibold text-amber-700 dark:text-amber-300">
									0x{tx.address.toString(16).toUpperCase().padStart(2, '0')}
								</span>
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
