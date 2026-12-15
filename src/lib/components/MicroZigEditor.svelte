<script lang="ts">
	import GuidedCoding from './learning/GuidedCoding.svelte';
	import { coding } from '$lib/learning/coding.svelte';
	import { inspectFirmware } from '$lib/sim/firmwareParser';
	import GlossaryTerm from '$lib/components/GlossaryTerm.svelte';
	import { useEngine } from '$lib/sim/context';
	const engine = useEngine();
	let { guided = false }: { guided?: boolean } = $props();
	import { FIRMWARE_EXAMPLES } from '$lib/sim/presets';
	import { highlightZig } from '$lib/utils/zigHighlight';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import CheckIcon from '@lucide/svelte/icons/check';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import CodeIcon from '@lucide/svelte/icons/code-xml';
	import HelpCircleIcon from '@lucide/svelte/icons/circle-help';
	import CpuIcon from '@lucide/svelte/icons/cpu';
	import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';
	import UsbIcon from '@lucide/svelte/icons/usb';

	let issue = $derived(inspectFirmware(engine.code).error);
	let copied = $state(false);
	let showGuide = $state(false);
	let textareaEl = $state<HTMLTextAreaElement | null>(null);
	let highlightEl = $state<HTMLPreElement | null>(null);
	let gutterEl = $state<HTMLDivElement | null>(null);

	let activeExample = $derived(
		FIRMWARE_EXAMPLES.find((e) => e.id === engine.activeExampleId) ?? FIRMWARE_EXAMPLES[0]
	);

	let highlightedHtml = $derived(highlightZig(engine.code));
	let lineNumbers = $derived.by(() => {
		const count = Math.max(1, engine.code.split('\n').length);
		return Array.from({ length: count }, (_, i) => i + 1);
	});

	let draft = $derived(engine.draftConfig);
	let running = $derived(engine.parsedConfig);
	let dirty = $derived(engine.hasUnflashedChanges);

	interface ConstantChip {
		symbol: string;
		label: string;
		runningText: string;
		draftText: string;
		changed: boolean;
		present: boolean;
		hint: string;
	}

	let constantChips = $derived<ConstantChip[]>([
		{
			symbol: 'POLL_INTERVAL_MS',
			label: 'Poll',
			runningText: `${running.pollIntervalMs}ms`,
			draftText: `${draft.pollIntervalMs}ms`,
			changed: draft.pollIntervalMs !== running.pollIntervalMs,
			present: /POLL_INTERVAL_MS/.test(engine.code),
			hint: 'Loop period in milliseconds (200–5000 ms)',
		},
		{
			symbol: 'BH1750_ADDR',
			label: 'BH1750',
			runningText: `0x${running.bh1750Addr.toString(16).toUpperCase()}`,
			draftText: `0x${draft.bh1750Addr.toString(16).toUpperCase()}`,
			changed: draft.bh1750Addr !== running.bh1750Addr,
			present: /BH1750_ADDR/.test(engine.code),
			hint: '7-bit I2C address for BH1750 light sensor (0x23 or 0x5C)',
		},
		{
			symbol: 'BME280_ADDR',
			label: 'BME280',
			runningText: `0x${running.bme280Addr.toString(16).toUpperCase()}`,
			draftText: `0x${draft.bme280Addr.toString(16).toUpperCase()}`,
			changed: draft.bme280Addr !== running.bme280Addr,
			present: /BME280_ADDR/.test(engine.code),
			hint: '7-bit I2C address for BME280 env sensor (0x76 or 0x77)',
		},
		{
			symbol: 'TEMP_WARN_C',
			label: 'Warn',
			runningText: `≥${running.tempWarnC}°C`,
			draftText: `≥${draft.tempWarnC}°C`,
			changed: draft.tempWarnC !== running.tempWarnC,
			present: /TEMP_WARN_C/.test(engine.code),
			hint: 'Temperature threshold (°C) that turns NeoPixel GP21 red',
		},
		{
			symbol: 'LUX_DARK_THRESHOLD',
			label: 'Dark',
			runningText: `<${running.luxDarkThreshold}lx`,
			draftText: `<${draft.luxDarkThreshold}lx`,
			changed: draft.luxDarkThreshold !== running.luxDarkThreshold,
			present: /LUX_DARK_THRESHOLD/.test(engine.code),
			hint: 'Ambient light floor (lx) that turns NeoPixel GP21 indigo',
		},
	]);

	function focusConstant(symbol: string) {
		if (!textareaEl) return;
		const re = new RegExp(`(${symbol}[^=]*=\\s*)([^;\\n]+)`);
		const match = re.exec(engine.code);
		if (!match) return;
		const valStart = match.index + match[1].length;
		const valEnd = valStart + match[2].trimEnd().length;
		const lineIndex = engine.code.slice(0, valStart).split('\n').length - 1;

		textareaEl.focus();
		textareaEl.setSelectionRange(valStart, valEnd);
		const lineHeightPx = 13 * 1.65;
		textareaEl.scrollTop = Math.max(0, lineIndex * lineHeightPx - 90);
		syncScroll();
	}

	function syncScroll() {
		if (!textareaEl) return;
		if (highlightEl) {
			highlightEl.scrollTop = textareaEl.scrollTop;
			highlightEl.scrollLeft = textareaEl.scrollLeft;
		}
		if (gutterEl) {
			gutterEl.scrollTop = textareaEl.scrollTop;
		}
	}

	function handleKeyDown(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && (e.key === 'Enter' || e.key.toLowerCase() === 's')) {
			e.preventDefault();
			engine.flashAndRun();
			return;
		}

		if (e.key === 'Tab' && !e.shiftKey && textareaEl) {
			e.preventDefault();
			const start = textareaEl.selectionStart;
			const end = textareaEl.selectionEnd;
			const indent = '    ';
			engine.code = engine.code.slice(0, start) + indent + engine.code.slice(end);
			queueMicrotask(() => {
				if (textareaEl) {
					textareaEl.selectionStart = textareaEl.selectionEnd = start + indent.length;
				}
			});
		}
	}

	function revertEdits() {
		engine.code = engine.flashedCode;
	}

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

{#if !guided}
	<div class="flex flex-wrap items-center gap-2 border-b p-3">
		{#each ['guided', 'full'] as mode}
			<Button variant={coding.mode === mode ? 'secondary' : 'ghost'} aria-pressed={coding.mode === mode}
				onclick={() => coding.mode = mode === 'full' ? 'full' : 'guided'}>
				{mode === 'guided' ? 'Guided coding' : 'Full editor'}
			</Button>
		{/each}
		<span class="text-xs text-muted-foreground">Each mode keeps its own draft and board in this tab.</span>
	</div>
{/if}
{#if !guided && coding.mode === 'guided'}
	<GuidedCoding />
{:else}
<div class="flex min-h-[600px] min-w-0 flex-1 flex-col">
	{#if guided}
		<div class="flex flex-wrap items-center gap-3 border-b p-3">
			<Button variant="outline" onclick={() => focusConstant('LUX_DARK_THRESHOLD')}>Select threshold value</Button>
			<Button variant="ghost" onclick={() => engine.code = FIRMWARE_EXAMPLES[0].code}>Restore example</Button>
			<p class="text-sm text-muted-foreground"><GlossaryTerm term="flashing" label="Flash & Run" /> applies the <GlossaryTerm term="constant" label="constants" /> to the simulated board.</p>
		</div>
	{:else}
	<!-- Context Explainer Banner -->
	<div
		class="border-b border-border bg-gradient-to-r from-amber-500/8 via-muted/25 to-sky-500/8 px-4 py-3"
	>
		<div class="flex flex-wrap items-center justify-between gap-2.5">
			<div class="flex min-w-[240px] flex-1 items-start gap-2.5">
				<span
					class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300"
				>
					<CodeIcon class="size-4" />
				</span>
				<div class="min-w-0 space-y-0.5">
					<div class="flex flex-wrap items-center gap-2 text-xs">
						<span class="font-bold text-foreground">RP2350 MicroZig Firmware Presets</span>
						<Badge variant="outline" class="h-4 px-1.5 font-mono text-[10px]">
							Simulated Runtime
						</Badge>
					</div>
					<p class="text-[11.5px] leading-relaxed text-muted-foreground">
						4 ready-to-run <GlossaryTerm term="zig" /> firmware examples for the Feather RP2350 + BH1750 + BME280 kit. The
						browser does not compile arbitrary Zig—clicking
						<strong class="font-semibold text-foreground">Flash &amp; Run</strong>
						applies supported <GlossaryTerm term="constant" label="constants" /> to the virtual board only.
						The comfort score uses fixed rules. Physical flashing requires a separate build.
					</p>
				</div>
			</div>

			<Button
				variant={showGuide ? 'secondary' : 'outline'}
				size="xs"
				onclick={() => (showGuide = !showGuide)}
				aria-expanded={showGuide}
			>
				<HelpCircleIcon class="size-3" />
				<span>{showGuide ? 'Hide Details' : 'How it works'}</span>
			</Button>
		</div>

		{#if showGuide}
			<div class="mt-3 grid grid-cols-1 gap-2 text-[11px] md:grid-cols-3">
				<div class="rounded-lg border border-border/75 bg-card/85 p-2.5">
					<div class="mb-1 flex items-center gap-1.5 font-semibold text-foreground">
						<CpuIcon class="size-3.5 text-amber-600 dark:text-amber-400" />
						<span>1. Pick a Firmware Mode</span>
					</div>
					<p class="leading-relaxed text-muted-foreground">
						Switch between <strong class="text-foreground">Sensor Telemetry</strong> (NDJSON stream),
						<strong class="text-foreground">I2C Bus Scanner</strong> (probes 0x08..0x77),
						<strong class="text-foreground">Comfort Beacon</strong> (0–100 score), or
						<strong class="text-foreground">Raw Register Inspector</strong> (0xD0 &amp; 0xF7..0xFE hex).
					</p>
				</div>

				<div class="rounded-lg border border-border/75 bg-card/85 p-2.5">
					<div class="mb-1 flex items-center gap-1.5 font-semibold text-foreground">
						<SlidersHorizontalIcon class="size-3.5 text-sky-600 dark:text-sky-400" />
						<span>2. Tune Live Constants</span>
					</div>
					<p class="leading-relaxed text-muted-foreground">
						Edit <code class="font-mono text-foreground">POLL_INTERVAL_MS</code>,
						<code class="font-mono text-foreground">BH1750_ADDR</code>,
						<code class="font-mono text-foreground">BME280_ADDR</code>,
						<code class="font-mono text-foreground">TEMP_WARN_C</code>, or
						<code class="font-mono text-foreground">LUX_DARK_THRESHOLD</code>—or click any constant
						pill in the footer to jump straight to it.
					</p>
				</div>

				<div class="rounded-lg border border-border/75 bg-card/85 p-2.5">
					<div class="mb-1 flex items-center gap-1.5 font-semibold text-foreground">
						<UsbIcon class="size-3.5 text-emerald-600 dark:text-emerald-400" />
						<span>3. Run Custom Zig on Hardware</span>
					</div>
					<p class="leading-relaxed text-muted-foreground">
						Need arbitrary custom Zig code? Edit and build the real MicroZig project in
						<code class="font-mono text-foreground">firmware/</code>, flash the
						<code class="font-mono text-foreground">.uf2</code> to your physical Feather RP2350, and
						click <strong class="text-foreground">Connect a real board</strong>.
					</p>
				</div>
			</div>
		{/if}
	</div>

	{#if engine.serialConnected}
		<p class="border-b border-border bg-muted/25 px-4 py-2.5 text-sm text-muted-foreground">
			You can edit or copy code while connected. Running examples and flashing from this editor work only with the virtual board.
		</p>
	{/if}

	<!-- Example selector -->
	<div class="flex flex-wrap items-center gap-2 border-b border-border bg-muted/25 px-4 py-2.5">
		<span
			class="mr-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
		>
			Examples:
		</span>
		{#each FIRMWARE_EXAMPLES as ex}
			{@const active = engine.activeExampleId === ex.id}
			<Button
				variant={active ? 'secondary' : 'outline'}
				size="sm"
				disabled={engine.serialConnected}
				onclick={() => {
					if (!dirty || confirm('Replace your unrun changes with this example?')) engine.selectExample(ex.id);
				}}
				title={ex.description}
				class={active
					? 'border-amber-500/50 bg-amber-500/15 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300'
					: 'text-muted-foreground hover:text-foreground'}
			>
				{ex.name}
			</Button>
		{/each}
	</div>

	{/if}
	{#if issue}
		<div role="alert" class="space-y-1 border-b bg-destructive/5 p-4 text-sm">
			<p>{issue.message} The running program is unchanged.</p>
			<details><summary class="cursor-pointer">Technical details</summary><code class="break-all">{issue.detail}</code></details>
		</div>
	{/if}
	<!-- Description + actions -->
	<div class="flex flex-wrap items-center justify-between gap-2.5 border-b border-border px-4 py-2.5">
		<div class="flex min-w-[180px] flex-1 flex-wrap items-center gap-2">
			<Badge variant="outline" class="font-mono text-[11px] text-foreground">
				{activeExample.filename}
			</Badge>
			<Badge variant="secondary" class="h-4.5 px-1.5 font-mono text-[10px] uppercase">
				mode: {running.mode}
			</Badge>
			{#if dirty}
				<Badge
					variant="outline"
					class="border-amber-500/45 bg-amber-500/15 font-mono text-[10px] font-semibold text-amber-800 dark:text-amber-300"
				>
					Unflashed changes
				</Badge>
			{/if}
			<span class="text-xs text-muted-foreground">
				{activeExample.description}
			</span>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			{#if dirty}
				<Button
					variant="ghost"
					size="sm"
					onclick={revertEdits}
					title="Revert to currently flashed firmware"
				>
					<RotateCcwIcon class="size-3.5" />
					<span>Revert</span>
				</Button>
			{/if}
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
				disabled={engine.serialConnected || !!issue}
				onclick={() => engine.flashAndRun()}
				title="Apply settings to virtual RP2350 (Ctrl/Cmd + Enter)"
				class="bg-amber-500 font-semibold text-zinc-950 shadow-xs hover:bg-amber-400 {dirty
					? 'ring-2 ring-amber-400/50 ring-offset-1 ring-offset-background'
					: ''}"
			>
				<ZapIcon class="size-3.5 fill-current" />
				<span>Flash &amp; Run</span>
				<kbd
					class="ml-0.5 hidden rounded bg-zinc-950/15 px-1 py-0.5 font-mono text-[10px] font-medium sm:inline"
				>
					⌘↵
				</kbd>
			</Button>
		</div>
	</div>

	<!-- Code Editor with Line Numbers & Zig Syntax Highlighting -->
	<div
		class="editor-surface relative flex min-h-[430px] flex-1 overflow-hidden bg-muted/25 dark:bg-zinc-950"
	>
		<!-- Line Number Gutter -->
		<div
			bind:this={gutterEl}
			aria-hidden="true"
			class="w-12 shrink-0 select-none overflow-hidden border-r border-border/70 bg-muted/45 py-4 pr-2.5 text-right font-mono text-[12px] leading-[1.65] text-muted-foreground/65 dark:bg-zinc-900/60"
		>
			{#each lineNumbers as num}
				<div>{num}</div>
			{/each}
		</div>

		<!-- Layered Highlight + Transparent Editable Textarea -->
		<div class="relative min-w-0 flex-1 overflow-hidden">
			<pre
				bind:this={highlightEl}
				aria-hidden="true"
				class="zig-highlight pointer-events-none absolute inset-0 m-0 overflow-hidden p-4 font-mono text-[13px] leading-[1.65] whitespace-pre"
				style="tab-size: 4;"
			>{@html highlightedHtml}</pre>

			<textarea
				bind:this={textareaEl}
				onscroll={syncScroll}
				onkeydown={handleKeyDown}
				class="relative z-10 h-full min-h-[430px] w-full resize-none border-0 bg-transparent p-4 font-mono text-[13px] leading-[1.65] text-transparent caret-amber-600 outline-none selection:bg-amber-500/25 focus-visible:ring-0 dark:caret-amber-400"
				spellcheck="false"
				autocomplete="off"
				autocapitalize="off"
				bind:value={engine.code}
				aria-label="MicroZig Zig firmware source code"
				style="tab-size: 4; white-space: pre;"
			></textarea>
		</div>
	</div>

	<!-- Interactive Live Constants Footer (click any pill to locate & edit in code) -->
	<footer
		class="flex flex-wrap items-center gap-1.5 border-t border-border bg-muted/40 px-3.5 py-2 text-[11px] text-muted-foreground"
	>
		<span class="mr-1 font-mono text-[10px] font-semibold uppercase tracking-wider">
			Live Constants:
		</span>

		{#each constantChips as chip (chip.symbol)}
			<button
				type="button"
				disabled={!chip.present}
				onclick={() => focusConstant(chip.symbol)}
				title={chip.present
					? `${chip.symbol} — ${chip.hint}. Click to jump to value in editor.`
					: `${chip.symbol} is not defined in this example`}
				class="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10.5px] transition-colors {chip.changed
					? 'border-amber-500/55 bg-amber-500/15 font-semibold text-amber-800 hover:bg-amber-500/25 dark:text-amber-300'
					: chip.present
						? 'border-border bg-card text-foreground hover:border-amber-500/45 hover:bg-amber-500/10'
						: 'cursor-not-allowed border-border/60 bg-muted/40 text-muted-foreground/55'}"
			>
				<span class="text-muted-foreground">{chip.label}:</span>
				<span>{chip.runningText}{chip.changed ? ` → ${chip.draftText}` : ''}</span>
			</button>
		{/each}

		<span class="ml-auto hidden text-[11px] text-muted-foreground lg:inline">
			Click a constant to jump to its line · Press <kbd class="rounded border border-border bg-card px-1 font-mono text-[10px]">⌘↵</kbd> to flash
		</span>
	</footer>
</div>

{/if}

<style>
	.zig-highlight :global(.zig-comment) {
		color: #64748b;
		font-style: italic;
	}

	.zig-highlight :global(.zig-keyword) {
		color: #9333ea;
		font-weight: 600;
	}

	.zig-highlight :global(.zig-type) {
		color: #0284c7;
		font-weight: 600;
	}

	.zig-highlight :global(.zig-builtin) {
		color: #d97706;
		font-weight: 600;
	}

	.zig-highlight :global(.zig-string) {
		color: #059669;
	}

	.zig-highlight :global(.zig-number) {
		color: #e11d48;
	}

	.zig-highlight :global(.zig-const) {
		color: #b45309;
		font-weight: 600;
	}

	:global(.dark) .zig-highlight :global(.zig-comment) {
		color: #71717a;
	}

	:global(.dark) .zig-highlight :global(.zig-keyword) {
		color: #c084fc;
	}

	:global(.dark) .zig-highlight :global(.zig-type) {
		color: #38bdf8;
	}

	:global(.dark) .zig-highlight :global(.zig-builtin) {
		color: #fbbf24;
	}

	:global(.dark) .zig-highlight :global(.zig-string) {
		color: #34d399;
	}

	:global(.dark) .zig-highlight :global(.zig-number) {
		color: #fb7185;
	}

	:global(.dark) .zig-highlight :global(.zig-const) {
		color: #fcd34d;
	}
</style>
