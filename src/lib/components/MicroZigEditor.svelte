<script lang="ts">
	import { engine } from '$lib/sim/engine.svelte';
	import { FIRMWARE_EXAMPLES } from '$lib/sim/presets';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import CheckIcon from '@lucide/svelte/icons/check';
	import ZapIcon from '@lucide/svelte/icons/zap';

	let copied = $state(false);
	let activeExample = $derived(
		FIRMWARE_EXAMPLES.find((e) => e.id === engine.activeExampleId) ?? FIRMWARE_EXAMPLES[0]
	);

	async function copyCode() {
		try {
			await navigator.clipboard.writeText(engine.code);
			copied = true;
			setTimeout(() => (copied = false), 1500);
		} catch {
			// ignore
		}
	}
</script>

<div class="flex h-full min-h-[600px] flex-1 flex-col">
	<!-- Example selector -->
	<div class="border-b border-border bg-muted/25 px-4 py-3">
		<div class="flex flex-wrap gap-2">
			{#each FIRMWARE_EXAMPLES as ex}
				{@const active = engine.activeExampleId === ex.id}
				<Button
					variant={active ? 'secondary' : 'outline'}
					size="sm"
					onclick={() => engine.selectExample(ex.id)}
					class={active
						? 'border-amber-500/50 bg-amber-500/15 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300'
						: 'text-muted-foreground hover:text-foreground'}
				>
					{ex.name}
				</Button>
			{/each}
		</div>
	</div>

	<!-- Description + actions -->
	<div class="flex flex-wrap items-center justify-between gap-2.5 border-b border-border px-4 py-2.5">
		<div class="flex min-w-[180px] flex-1 flex-wrap items-center gap-2">
			<Badge variant="outline" class="font-mono text-[11px] text-foreground">
				{activeExample.filename}
			</Badge>
			<span class="text-xs text-muted-foreground">
				{activeExample.description}
			</span>
		</div>
		<div class="flex items-center gap-2">
			<Button variant="outline" size="sm" onclick={copyCode}>
				{#if copied}
					<CheckIcon class="size-3.5 text-emerald-600 dark:text-emerald-400" />
					<span>Copied</span>
				{:else}
					<CopyIcon class="size-3.5" />
					<span>Copy Zig</span>
				{/if}
			</Button>
			<Button
				size="sm"
				onclick={() => engine.flashAndRun()}
				class="bg-amber-500 font-semibold text-zinc-950 shadow-xs hover:bg-amber-400"
			>
				<ZapIcon class="size-3.5 fill-current" />
				<span>Flash &amp; Run</span>
			</Button>
		</div>
	</div>

	<!-- Code Editor -->
	<div class="flex min-h-[440px] flex-1 bg-muted/30 dark:bg-zinc-950/90">
		<textarea
			class="h-full min-h-[440px] w-full flex-1 resize-y border-0 bg-transparent p-5 font-mono text-[13px] leading-relaxed text-foreground outline-none focus-visible:ring-0"
			spellcheck="false"
			bind:value={engine.code}
			aria-label="MicroZig Zig firmware source code"
			style="tab-size: 4; white-space: pre;"
		></textarea>
	</div>

	<!-- Parsed metadata footer -->
	<footer
		class="flex flex-wrap items-center gap-2 border-t border-border bg-muted/40 px-3.5 py-2 text-[11px] text-muted-foreground"
	>
		<Badge variant="outline" class="font-mono text-[10px]">
			Target: rp2350 (MicroZig)
		</Badge>
		<Badge variant="outline" class="font-mono text-[10px]">
			Poll: {engine.parsedConfig.pollIntervalMs} ms
		</Badge>
		<Badge variant="outline" class="font-mono text-[10px]">
			BH1750: 0x{engine.parsedConfig.bh1750Addr.toString(16).toUpperCase()}
		</Badge>
		<Badge variant="outline" class="font-mono text-[10px]">
			BME280: 0x{engine.parsedConfig.bme280Addr.toString(16).toUpperCase()}
		</Badge>
		<Badge variant="outline" class="font-mono text-[10px]">
			Warn: ≥{engine.parsedConfig.tempWarnC}°C
		</Badge>
		<Badge variant="outline" class="font-mono text-[10px]">
			Dark: &lt;{engine.parsedConfig.luxDarkThreshold} lx
		</Badge>
		<span class="ml-auto hidden sm:inline">
			Live constants:
			<code class="rounded bg-amber-500/15 px-1 font-mono text-amber-700 dark:text-amber-300">
				POLL_INTERVAL_MS
			</code>,
			<code class="rounded bg-amber-500/15 px-1 font-mono text-amber-700 dark:text-amber-300">
				*_ADDR
			</code>,
			<code class="rounded bg-amber-500/15 px-1 font-mono text-amber-700 dark:text-amber-300">
				TEMP_WARN_C
			</code>
		</span>
	</footer>
</div>
