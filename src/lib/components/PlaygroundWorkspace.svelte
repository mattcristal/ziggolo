<script lang="ts">
	import { coding } from '$lib/learning/coding.svelte';
	import HowItWorks from '$lib/components/HowItWorks.svelte';
	import GlossaryText from '$lib/components/GlossaryText.svelte';
	import { engine } from '$lib/sim/engine.svelte';
	import { rgbToHex } from '$lib/sim/metrics';
	import type { ConsoleTab, PageTab, PlaygroundRoute } from '$lib/stores/navigation';
	import SidebarNav, { playgroundItems } from './SidebarNav.svelte';
	import FeedbackCard from './learning/FeedbackCard.svelte';
	import { FeedbackTracker } from '$lib/learning/feedback';
	import type { Feedback } from '$lib/learning/feedbackText';
	import HardwareWorkbench from './HardwareWorkbench.svelte';
	import LiveTelemetryBar from './LiveTelemetryBar.svelte';
	import QuickEnvironmentBar from './QuickEnvironmentBar.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import CpuIcon from '@lucide/svelte/icons/cpu';
	import ActivityIcon from '@lucide/svelte/icons/activity';
	import TerminalIcon from '@lucide/svelte/icons/terminal';
	import CableIcon from '@lucide/svelte/icons/cable';
	import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';

	let { route, navigateTo }: {
		route: PlaygroundRoute;
		navigateTo: (page: PageTab, consoleTab?: ConsoleTab) => void;
	} = $props();

	let activePage = $derived(route.page);
	let activeConsoleTab = $derived(route.consoleTab ?? 'serial');
	let activeNavMeta = $derived(playgroundItems[activePage]);
	let neoHex = $derived(rgbToHex(engine.neoPixel.r, engine.neoPixel.g, engine.neoPixel.b));
	const key = 'ziggolo:playground-feedback';
	function preference() {
		try {
			const saved = localStorage.getItem(key);
			if (saved === 'off' || saved === 'problems') return saved;
		} catch { /* Memory only. */ }
		return 'all';
	}
	let level = $state(preference());
	// Keep connection history while switching between tools.
	const tracker = new FeedbackTracker();
	let message = $state.raw<Feedback | null>(null);
	$effect(() => {
		const next = tracker.update(engine);
		if (next !== undefined) message = next;
	});
	$effect(() => {
		try { localStorage.setItem(key, level); } catch { /* Memory only. */ }
	});
</script>

{#snippet feedback()}
	{#if !engine.serialConnected && (level === 'all' || (level === 'problems' && (message?.kind === 'problem' || message?.kind === 'warning')))}
		<FeedbackCard {message} />
	{/if}
{/snippet}

<div class="motion-enter mx-auto grid w-full max-w-[1480px] gap-4 px-4 py-4 sm:px-6 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-6 lg:py-6">
	<SidebarNav {activePage} />
	<div class="min-w-0">
		<div class="mb-4 flex flex-wrap items-end justify-between gap-2">
			<div>
				<h1 data-view-heading tabindex="-1" class="text-2xl font-bold tracking-tight outline-none sm:text-3xl">{activeNavMeta.label}</h1>
				<p class="mt-1 text-sm text-muted-foreground"><GlossaryText text={activeNavMeta.subtitle} terms={{
					microzig: 'MicroZig', firmware: 'firmware', serial: 'serial', i2c: 'I2C',
					data: 'sensor data', board: 'board'
				}} /></p>
			</div>
			{#if !engine.serialConnected}
				<HowItWorks engine={activePage === 'code' && coding.mode === 'guided' ? coding.board : engine} />
				<label class="flex max-w-full flex-wrap items-center gap-2 text-sm text-muted-foreground">Learning tips
					<select class="max-w-full rounded-md border bg-background px-2 py-1.5 text-foreground" bind:value={level}>
						<option value="all">All</option>
						<option value="problems">Warnings &amp; problems</option>
						<option value="off">Off</option>
					</select>
				</label>
			{/if}
			{#if activePage === 'workbench' && !engine.serialConnected}
				<LiveTelemetryBar onNavigate={navigateTo} />
			{/if}
		</div>

		{#key activePage}
			{#if activePage === 'workbench'}
				{#if engine.serialConnected}
					{@render simulationNotice('Virtual workbench', 'The power, reset, and cable controls work only with the virtual board. Disconnect your real board to resume the simulation.')}
				{:else}
					<HardwareWorkbench />
					{@render feedback()}
				{/if}
			{:else if activePage === 'code'}
				{#if coding.mode === 'full'}{@render feedback()}{/if}
				<div class="flex flex-col gap-4">
					<Card.Root class="flex min-h-[600px] flex-col gap-0 overflow-hidden py-0">
						{#await import('$lib/components/MicroZigEditor.svelte')}
							<p role="status" class="p-4">Loading the editor…</p>
						{:then { default: MicroZigEditor }}
							<MicroZigEditor />
						{:catch}
							<p role="alert" class="p-4">The editor could not load. Check your connection and reload the page.</p>
						{/await}
					</Card.Root>

					{#if coding.mode === 'full' && !engine.serialConnected}
						<Card.Root size="sm">
							<Card.Content class="flex flex-wrap items-center justify-between gap-3 py-1">
								<div class="flex flex-wrap items-center gap-3 text-xs">
									<div class="flex items-center gap-2">
										<span
											class="size-2.5 shrink-0 rounded-full"
											style="background-color: {neoHex}; box-shadow: 0 0 8px {neoHex};"
										></span>
										<span class="font-medium text-muted-foreground">NeoPixel GP21:</span>
										<span class="font-mono font-semibold text-foreground">
											{neoHex.toUpperCase()}
										</span>
									</div>
									<span class="hidden text-border sm:inline">|</span>
									<div class="flex items-center gap-1.5 font-mono">
										<span class="text-muted-foreground">Status:</span>
										<span class="font-semibold capitalize text-foreground">
											{engine.firmwareStatus}
										</span>
									</div>
									{#if engine.serialLines.length > 0}
										{@const lastLine = engine.serialLines[engine.serialLines.length - 1]}
										<span class="hidden text-border md:inline">|</span>
										<div class="hidden max-w-md items-center gap-1.5 truncate font-mono md:flex">
											<span class="text-muted-foreground">Serial:</span>
											<span class="truncate text-foreground/85">{lastLine.text}</span>
										</div>
									{/if}
								</div>

								<div class="flex flex-wrap items-center gap-1.5">
									<Button
										variant="outline"
										size="xs"
										onclick={() => navigateTo('console', 'serial')}
									>
										<TerminalIcon class="size-3" />
										<span>Serial Console</span>
									</Button>
									<Button
										variant="outline"
										size="xs"
										onclick={() => navigateTo('console', 'i2c')}
									>
										<CableIcon class="size-3" />
										<span>I2C1 Bus</span>
									</Button>
									<Button
										variant="outline"
										size="xs"
										onclick={() => navigateTo('environment')}
									>
										<SlidersHorizontalIcon class="size-3" />
										<span>Environment</span>
									</Button>
								</div>
							</Card.Content>
						</Card.Root>
					{/if}
				</div>
			{:else if activePage === 'console'}
				{@render feedback()}
				<Card.Root class="flex min-h-[600px] flex-col gap-0 overflow-hidden py-0">
					<Tabs.Root
						value={activeConsoleTab}
						onValueChange={(value) => navigateTo('console', value as ConsoleTab)}
						class="flex flex-1 flex-col gap-0"
					>
						<div
							class="flex items-center overflow-x-auto border-b border-border bg-muted/40 px-3 pt-2"
						>
							<Tabs.List variant="line" class="h-9 gap-1 bg-transparent p-0">
								<Tabs.Trigger
									value="serial"
									class="gap-1.5 px-2.5 pb-2 text-xs font-semibold sm:text-sm"
								>
									<TerminalIcon class="size-3.5" />
									<span>Serial Console</span>
									<Badge variant="secondary" class="h-4 px-1.5 font-mono text-[10px]">
										{engine.serialLines.length}
									</Badge>
								</Tabs.Trigger>
								<Tabs.Trigger
									value="i2c"
									class="gap-1.5 px-2.5 pb-2 text-xs font-semibold sm:text-sm"
								>
									<CableIcon class="size-3.5" />
									<span>I2C1 Bus</span>
									{#if !engine.serialConnected}
										<Badge variant="secondary" class="h-4 px-1.5 font-mono text-[10px]">
											{engine.i2cLog.length}
										</Badge>
									{/if}
								</Tabs.Trigger>
							</Tabs.List>
						</div>

						<Tabs.Content value="serial" class="mt-0 flex flex-1 flex-col">
							{#key engine.sourceMode}
								{#await import('$lib/components/SerialConsole.svelte') then { default: SerialConsole }}
									<SerialConsole />
								{/await}
							{/key}
						</Tabs.Content>
						<Tabs.Content value="i2c" class="mt-0 flex flex-1 flex-col">
							{#if engine.serialConnected}
								<div class="space-y-3 p-4 text-sm">
									<p>The I2C monitor shows messages between the virtual board and its sensors. To see messages from your real board, use the Serial Console.</p>
									<Button variant="outline" onclick={() => navigateTo('console', 'serial')}>Open Serial Console</Button>
								</div>
							{:else}
								{#await import('$lib/components/I2CBusMonitor.svelte') then { default: I2CBusMonitor }}
									<I2CBusMonitor />
								{/await}
							{/if}
						</Tabs.Content>
					</Tabs.Root>
				</Card.Root>
			{:else if activePage === 'environment' && engine.serialConnected}
				{@render simulationNotice('Virtual environment', 'The sliders and presets change only the virtual sensors. To change a real reading, change the conditions around your physical sensors.')}
			{:else if activePage === 'environment'}
				<div class="flex flex-col gap-4">
					{#await import('$lib/components/EnvironmentControls.svelte') then { default: EnvironmentControls }}
						<EnvironmentControls {feedback} />
					{/await}

					<Card.Root size="sm">
						<Card.Content class="flex flex-wrap items-center justify-between gap-3 py-1">
							<div class="flex flex-wrap items-center gap-3 text-xs">
								<div class="flex items-center gap-2">
									<span
										class="size-2.5 shrink-0 rounded-full"
										style="background-color: {neoHex}; box-shadow: 0 0 8px {neoHex};"
									></span>
									<span class="font-medium text-muted-foreground">NeoPixel GP21:</span>
									<span class="font-mono font-semibold text-foreground">
										{neoHex.toUpperCase()}
									</span>
								</div>
								<span class="hidden text-border sm:inline">|</span>
								<div class="flex items-center gap-1.5 font-mono">
									<span class="text-muted-foreground">BH1750:</span>
									<span class="font-semibold" style:color="var(--telemetry-lux)">
										{engine.bh1750Powered
											? `${(engine.latest?.lux ?? engine.env.lux).toFixed(0)} lx`
											: 'NO PWR'}
									</span>
								</div>
								<span class="hidden text-border sm:inline">|</span>
								<div class="flex items-center gap-1.5 font-mono">
									<span class="text-muted-foreground">BME280:</span>
									<span class="font-semibold" style:color="var(--telemetry-temp)">
										{engine.bme280Powered
											? `${(engine.latest?.temp_c ?? engine.env.tempC).toFixed(1)}°C`
											: 'NO PWR'}
									</span>
									{#if engine.bme280Powered}
										<span class="text-muted-foreground">·</span>
										<span class="font-semibold" style:color="var(--telemetry-hum)">
											{(engine.latest?.hum_pct ?? engine.env.humPct).toFixed(0)}%
										</span>
										<span class="text-muted-foreground">·</span>
										<span class="font-semibold" style:color="var(--telemetry-press)">
											{(engine.latest?.press_hpa ?? engine.env.pressHpa).toFixed(1)} hPa
										</span>
									{/if}
								</div>
							</div>

							<div class="flex flex-wrap items-center gap-1.5">
								<Button
									variant="outline"
									size="xs"
									onclick={() => navigateTo('workbench')}
								>
									<CpuIcon class="size-3" />
									<span>My Board</span>
								</Button>
								<Button
									variant="outline"
									size="xs"
									onclick={() => navigateTo('dashboard')}
								>
									<ActivityIcon class="size-3" />
									<span>Sensor Readings</span>
								</Button>
							</div>
						</Card.Content>
					</Card.Root>
				</div>
			{:else}
				<div class="flex flex-col gap-4">
					{#await import('$lib/components/SensorDashboard.svelte')}
						<p role="status">Loading sensor readings…</p>
					{:then { default: SensorDashboard }}
						<SensorDashboard />
					{:catch}
						<p role="alert">Sensor Readings could not load. Check your connection and reload the page.</p>
					{/await}

					{#if !engine.serialConnected}
						<QuickEnvironmentBar idPrefix="dash" />
						{@render feedback()}
					{/if}
				</div>
			{/if}
		{/key}
	</div>
</div>

{#snippet simulationNotice(title: string, description: string)}
	<Card.Root>
		<Card.Header>
			<Card.Title class="text-lg">{title}</Card.Title>
			<Card.Description>{description}</Card.Description>
		</Card.Header>
		<Card.Content>
			<Button variant="outline" onclick={() => navigateTo('dashboard')}>Open Sensor Readings</Button>
		</Card.Content>
	</Card.Root>
{/snippet}
