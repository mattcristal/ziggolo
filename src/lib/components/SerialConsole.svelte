<script lang="ts">
	import { engine } from '$lib/sim/engine.svelte';
	import { ENVIRONMENT_PRESETS } from '$lib/sim/presets';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import SendHorizontalIcon from '@lucide/svelte/icons/send-horizontal';
	import TerminalIcon from '@lucide/svelte/icons/terminal';
	import UsbIcon from '@lucide/svelte/icons/usb';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import CheckIcon from '@lucide/svelte/icons/check';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';

	type LogFilter = 'all' | 'json' | 'events' | 'cmd';

	const QUICK_COMMANDS: { cmd: string; hint: string }[] = [
		{ cmd: 'help', hint: 'List all available commands' },
		{ cmd: 'status', hint: 'Show RP2350 & sensor power status' },
		{ cmd: 'scan', hint: 'Switch firmware to I2C Bus Scanner' },
		{ cmd: 'preset storm', hint: 'Simulate Storm Front weather' },
		{ cmd: 'preset sunny', hint: 'Simulate Sunny Desk conditions' },
		{ cmd: 'led on', hint: 'Turn GPIO 7 Red LED HIGH' },
		{ cmd: 'reset', hint: 'Reboot Feather RP2350' }
	];

	let cmdInput = $state('');
	let autoScroll = $state(true);
	let activeFilter = $state<LogFilter>('all');
	let copied = $state(false);
	let cmdHistory = $state<string[]>([]);
	let historyIdx = $state(-1);
	let logEl: HTMLDivElement | null = null;
	let inputEl: HTMLInputElement | null = null;

	let jsonCount = $derived(engine.serialLines.filter((l) => l.level === 'json').length);
	let eventCount = $derived(
		engine.serialLines.filter(
			(l) => l.level === 'sys' || l.level === 'warn' || l.level === 'error' || l.level === 'info'
		).length
	);
	let cmdCount = $derived(engine.serialLines.filter((l) => l.level === 'rx').length);

	let filteredLines = $derived(
		engine.serialLines.filter((line) => {
			if (activeFilter === 'all') return true;
			if (activeFilter === 'json') return line.level === 'json';
			if (activeFilter === 'cmd') return line.level === 'rx';
			return (
				line.level === 'sys' ||
				line.level === 'warn' ||
				line.level === 'error' ||
				line.level === 'info'
			);
		})
	);

	$effect(() => {
		const _len = filteredLines.length;
		if (autoScroll && logEl) {
			queueMicrotask(() => {
				if (logEl) logEl.scrollTop = logEl.scrollHeight;
			});
		}
	});

	async function runCommand(rawInput: string) {
		const raw = rawInput.trim();
		if (!raw) return;
		cmdInput = '';
		cmdHistory = [raw, ...cmdHistory.filter((c) => c !== raw)].slice(0, 25);
		historyIdx = -1;

		engine.appendSerial('rx', raw);

		const parts = raw.toLowerCase().split(/\s+/);
		const cmd = parts[0];

		if (cmd === 'clear') {
			engine.clearSerial();
			return;
		}

		// When connected to real hardware over Web Serial, transmit directly to USB-CDC
		if (engine.serialConnected) {
			const ok = await engine.sendSerialCommand(raw);
			if (!ok) {
				engine.appendSerial('warn', 'Could not write to USB Serial port (port may be read-only or closed).');
			}
			return;
		}

		if (cmd === 'help') {
			engine.appendSerial(
				'sys',
				'Commands: help | status | scan | reset | clear | preset <sunny|night|steam|storm|cold|sun> | led <on|off>'
			);
		} else if (cmd === 'reset') {
			engine.pressReset();
		} else if (cmd === 'scan') {
			engine.selectExample('i2c_bus_scan');
		} else if (cmd === 'status') {
			const l = engine.latest;
			engine.appendSerial(
				'info',
				`RP2350=${engine.firmwareStatus} | BH1750(0x${engine.bh1750Address.toString(16)})=${engine.bh1750Powered ? 'PWR' : 'OFF'} | BME280(0x${engine.bme280Address.toString(16)})=${engine.bme280Powered ? 'PWR' : 'OFF'} | Latest=${l ? `${l.temp_c ?? '?'}°C ${l.hum_pct ?? '?'}% ${l.press_hpa ?? '?'}hPa ${l.lux ?? '?'}lx` : 'none'}`
			);
		} else if (cmd === 'led') {
			engine.redLedOn = parts[1] !== 'off';
			engine.appendSerial('info', `GPIO 7 Red LED set to ${engine.redLedOn ? 'HIGH' : 'LOW'}`);
		} else if (cmd === 'preset') {
			const q = parts[1] ?? '';
			const found = ENVIRONMENT_PRESETS.find(
				(p) => p.id.includes(q) || p.label.toLowerCase().includes(q)
			);
			if (found) {
				engine.applyPreset(found);
			} else {
				engine.appendSerial(
					'warn',
					`Unknown preset "${q}". Try: sunny, night, steam, storm, cold, sun`
				);
			}
		} else {
			engine.appendSerial('warn', `Unknown command "${raw}". Type "help" for available commands.`);
		}
	}

	function handleCommand(e: SubmitEvent) {
		e.preventDefault();
		runCommand(cmdInput);
	}

	function handleKeyDown(e: KeyboardEvent) {
		if (e.key === 'ArrowUp' && cmdHistory.length > 0) {
			e.preventDefault();
			historyIdx = Math.min(cmdHistory.length - 1, historyIdx + 1);
			cmdInput = cmdHistory[historyIdx];
		} else if (e.key === 'ArrowDown') {
			e.preventDefault();
			if (historyIdx > 0) {
				historyIdx -= 1;
				cmdInput = cmdHistory[historyIdx];
			} else {
				historyIdx = -1;
				cmdInput = '';
			}
		}
	}

	async function copyLogs() {
		const text = filteredLines.map((l) => `${l.timestamp}  ${l.text}`).join('\n');
		if (!text) return;
		try {
			await navigator.clipboard.writeText(text);
			copied = true;
			setTimeout(() => (copied = false), 1500);
		} catch {
			// ignore
		}
	}

	function jsonValueClass(key: string): string {
		if (key.includes('temp')) return 'text-rose-600 dark:text-rose-400';
		if (key.includes('hum')) return 'text-sky-600 dark:text-sky-400';
		if (key.includes('press')) return 'text-purple-600 dark:text-purple-400';
		if (key.includes('lux')) return 'text-amber-700 dark:text-amber-300';
		return 'text-emerald-700 dark:text-emerald-300';
	}

	function levelBadge(level: string): { label: string; badgeClass: string; textClass: string } {
		switch (level) {
			case 'json':
				return {
					label: 'DATA',
					badgeClass:
						'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
					textClass: 'text-emerald-700 dark:text-emerald-300'
				};
			case 'sys':
				return {
					label: 'SYS',
					badgeClass:
						'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
					textClass: 'text-amber-800 dark:text-amber-200'
				};
			case 'warn':
				return {
					label: 'WARN',
					badgeClass:
						'border-orange-500/35 bg-orange-500/12 text-orange-700 dark:border-orange-500/35 dark:bg-orange-500/15 dark:text-orange-300',
					textClass: 'text-orange-700 dark:text-orange-200'
				};
			case 'error':
				return {
					label: 'ERR',
					badgeClass:
						'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300',
					textClass: 'text-rose-700 dark:text-rose-200'
				};
			case 'rx':
				return {
					label: 'CMD',
					badgeClass:
						'border-sky-500/35 bg-sky-500/12 text-sky-700 dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300',
					textClass: 'font-semibold text-sky-700 dark:text-sky-200'
				};
			default:
				return {
					label: 'INFO',
					badgeClass:
						'border-border bg-muted text-muted-foreground dark:border-zinc-600/50 dark:bg-zinc-800/80 dark:text-zinc-300',
					textClass: 'text-foreground dark:text-zinc-200'
				};
		}
	}
</script>

<div class="flex h-full min-h-[540px] flex-1 flex-col gap-3 p-3.5 sm:p-4">
	<!-- 1. EXPLAINER & INTERACTIVE COLOR-CODED FILTER BAR -->
	<div
		class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-gradient-to-r from-sky-500/8 via-muted/30 to-emerald-500/8 px-3.5 py-2.5"
	>
		<div class="flex items-center gap-2.5">
			<span
				class="flex size-9 shrink-0 items-center justify-center rounded-xl border border-sky-500/35 bg-sky-500/15 text-sky-700 dark:text-sky-300"
			>
				<TerminalIcon class="size-4.5" />
			</span>
			<div>
				<div class="flex flex-wrap items-center gap-1.5 text-xs font-bold text-foreground">
					<span>What is the Serial Console?</span>
					<span class="inline-flex items-center gap-1 font-normal text-muted-foreground">
						<UsbIcon class="size-3 text-sky-600 dark:text-sky-400" />
						Live USB-C text chat between the RP2350 and your computer.
					</span>
				</div>
				<div class="text-[11px] text-muted-foreground">
					Filter by message type or send a command directly to your virtual board below.
				</div>
			</div>
		</div>

		<!-- Filter Pills (double as the color legend!) -->
		<div class="flex flex-wrap items-center gap-1.5">
			<button
				type="button"
				onclick={() => (activeFilter = 'all')}
				class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all {activeFilter ===
				'all'
					? 'border-foreground/25 bg-foreground text-background shadow-2xs'
					: 'border-border bg-card text-muted-foreground hover:text-foreground'}"
			>
				<span>All</span>
				<span class="font-mono text-[10px] opacity-75">{engine.serialLines.length}</span>
			</button>

			<button
				type="button"
				onclick={() => (activeFilter = 'json')}
				class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all {activeFilter ===
				'json'
					? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 shadow-2xs dark:text-emerald-300'
					: 'border-border bg-card text-muted-foreground hover:text-foreground'}"
			>
				<span class="size-2 rounded-full bg-emerald-500"></span>
				<span>Telemetry</span>
				<span class="font-mono text-[10px] opacity-75">{jsonCount}</span>
			</button>

			<button
				type="button"
				onclick={() => (activeFilter = 'events')}
				class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all {activeFilter ===
				'events'
					? 'border-amber-500/50 bg-amber-500/15 text-amber-800 shadow-2xs dark:text-amber-300'
					: 'border-border bg-card text-muted-foreground hover:text-foreground'}"
			>
				<span class="size-2 rounded-full bg-amber-500"></span>
				<span>Events</span>
				<span class="font-mono text-[10px] opacity-75">{eventCount}</span>
			</button>

			<button
				type="button"
				onclick={() => (activeFilter = 'cmd')}
				class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all {activeFilter ===
				'cmd'
					? 'border-sky-500/50 bg-sky-500/15 text-sky-700 shadow-2xs dark:text-sky-300'
					: 'border-border bg-card text-muted-foreground hover:text-foreground'}"
			>
				<span class="size-2 rounded-full bg-sky-500"></span>
				<span>Commands</span>
				<span class="font-mono text-[10px] opacity-75">{cmdCount}</span>
			</button>
		</div>
	</div>

	<!-- 2. THEME-AWARE TERMINAL WINDOW -->
	<div
		class="flex flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-xs dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
	>
		<!-- Terminal Window Titlebar -->
		<div
			class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/45 px-3.5 py-2 dark:border-zinc-800/90 dark:bg-zinc-900/90"
		>
			<div class="flex items-center gap-3">
				<!-- Subtle window dots -->
				<div class="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
					<span class="size-2.5 rounded-full bg-border dark:bg-zinc-700"></span>
					<span class="size-2.5 rounded-full bg-border dark:bg-zinc-700"></span>
					<span class="size-2.5 rounded-full bg-border dark:bg-zinc-700"></span>
				</div>

				<div class="flex items-center gap-2 font-mono text-[11px]">
					<span
						class="size-2 rounded-full {engine.sourceMode === 'serial'
							? 'bg-emerald-500 shadow-[0_0_8px_#10b981]'
							: engine.running
								? 'bg-sky-500 shadow-[0_0_8px_#0ea5e9]'
								: 'bg-amber-500'}"
					></span>
					<span class="font-semibold text-foreground dark:text-zinc-200">
						{engine.sourceMode === 'serial' ? 'USB-CDC Hardware' : 'Virtual USB-CDC'}
					</span>
					<span class="text-muted-foreground/50">·</span>
					<span class="text-muted-foreground">115200 baud</span>
				</div>
			</div>

			<div class="flex items-center gap-2.5">
				<div class="flex items-center gap-1.5">
					<Switch id="serial-autoscroll" size="sm" bind:checked={autoScroll} />
					<Label for="serial-autoscroll" class="cursor-pointer text-[11px] text-muted-foreground">
						Auto-scroll
					</Label>
				</div>

				<Button
					variant="ghost"
					size="xs"
					onclick={copyLogs}
					disabled={filteredLines.length === 0}
					class="h-6 gap-1 px-2 text-[11px] text-muted-foreground hover:text-foreground"
				>
					{#if copied}
						<CheckIcon class="size-3 text-emerald-600 dark:text-emerald-400" />
						<span class="text-emerald-700 dark:text-emerald-300">Copied</span>
					{:else}
						<CopyIcon class="size-3" />
						<span>Copy</span>
					{/if}
				</Button>

				<Button
					variant="ghost"
					size="xs"
					onclick={() => engine.clearSerial()}
					disabled={engine.serialLines.length === 0}
					class="h-6 gap-1 px-2 text-[11px] text-muted-foreground hover:text-rose-600 dark:hover:text-rose-300"
				>
					<Trash2Icon class="size-3" />
					<span>Clear</span>
				</Button>
			</div>
		</div>

		<!-- Log Output Stream -->
		<div
			class="max-h-[460px] min-h-[340px] flex-1 overflow-y-auto bg-muted/20 px-3 py-2.5 font-mono text-xs leading-relaxed dark:bg-zinc-950"
			bind:this={logEl}
		>
			{#if filteredLines.length === 0}
				<div class="flex h-full min-h-[260px] flex-col items-center justify-center gap-2 text-center">
					<TerminalIcon class="size-7 text-muted-foreground/40" />
					<div class="text-xs font-medium text-muted-foreground">
						{engine.serialLines.length === 0
							? 'Waiting for USB-CDC serial output from Feather RP2350...'
							: 'No messages match this filter yet.'}
					</div>
					{#if activeFilter !== 'all'}
						<button
							type="button"
							onclick={() => (activeFilter = 'all')}
							class="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] text-foreground hover:bg-muted"
						>
							Show all messages
						</button>
					{/if}
				</div>
			{:else}
				<div class="flex flex-col gap-0.5">
					{#each filteredLines as line (line.id)}
						{@const meta = levelBadge(line.level)}
						{@const jsonEntries = line.jsonEntries ?? null}
						<div
							class="group flex items-baseline gap-2.5 rounded-md px-2 py-1 transition-colors hover:bg-muted/65 dark:hover:bg-white/[0.04]"
						>
							<span class="shrink-0 select-none text-[11px] text-muted-foreground/75 tabular-nums">
								{line.timestamp}
							</span>

							<span
								class="inline-flex w-11 shrink-0 select-none items-center justify-center rounded border px-1 py-0 text-[9.5px] font-bold tracking-wider {meta.badgeClass}"
							>
								{meta.label}
							</span>

							<div class="min-w-0 flex-1 break-all">
								{#if jsonEntries}
									<span class="text-muted-foreground/60">{'{'}</span>{#each jsonEntries as [k, v], idx}<span class="text-muted-foreground">{k}</span><span class="text-muted-foreground/50">:</span><span class="font-semibold {jsonValueClass(k)}">{JSON.stringify(v)}</span>{#if idx < jsonEntries.length - 1}<span class="text-muted-foreground/50">, </span>{/if}{/each}<span class="text-muted-foreground/60">{'}'}</span>
								{:else if line.level === 'rx'}
									<span class="mr-1 select-none text-sky-600 dark:text-sky-400">&gt;</span><span class={meta.textClass}>{line.text.replace(/^>\s*/, '')}</span>
								{:else}
									<span class={meta.textClass}>{line.text}</span>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>

		<!-- Quick Commands Bar -->
		<div
			class="flex flex-wrap items-center gap-1.5 border-t border-border bg-muted/30 px-3.5 py-2 dark:border-zinc-800/80 dark:bg-zinc-900/50"
		>
			<span class="mr-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
				Quick Cmds:
			</span>
			{#each QUICK_COMMANDS as item (item.cmd)}
				<button
					type="button"
					title={item.hint}
					onclick={() => {
						runCommand(item.cmd);
						inputEl?.focus();
					}}
					class="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-foreground transition-colors hover:border-amber-500/50 hover:bg-amber-500/10 hover:text-amber-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-amber-200"
				>
					<span class="text-amber-600 dark:text-amber-500/80">$</span>
					<span>{item.cmd}</span>
				</button>
			{/each}
		</div>

		<!-- Integrated Terminal Command Prompt -->
		<form
			class="flex items-center gap-2 border-t border-border bg-muted/45 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/95"
			onsubmit={handleCommand}
		>
			<span
				class="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-amber-500/35 bg-amber-500/15 px-2 py-1 font-mono text-[11px] font-bold text-amber-800 dark:text-amber-300"
			>
				<span>rp2350</span>
				<ChevronRightIcon class="size-3.5 text-amber-600 dark:text-amber-400" />
			</span>

			<input
				bind:this={inputEl}
				type="text"
				bind:value={cmdInput}
				onkeydown={handleKeyDown}
				placeholder='Type a command ("help", "status", "scan", "preset storm") · ↑↓ history'
				aria-label="RP2350 serial console command"
				class="h-8 min-w-0 flex-1 bg-transparent font-mono text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
			/>

			<Button
				type="submit"
				size="sm"
				class="h-8 gap-1.5 bg-amber-500 px-3 font-semibold text-zinc-950 hover:bg-amber-400"
			>
				<SendHorizontalIcon class="size-3.5" />
				<span>Send</span>
			</Button>
		</form>
	</div>
</div>
