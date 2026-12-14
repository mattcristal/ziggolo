<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { fly, type TransitionConfig } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { ModeWatcher } from 'mode-watcher';
	import { engine } from '$lib/sim/engine.svelte';
	import { rgbToHex } from '$lib/sim/metrics';
	import { docsDialog } from '$lib/stores/docsDialog.svelte';
	import { onboarding } from '$lib/stores/onboarding.svelte';
	import type { HardwareDocTopicId } from '$lib/data/hardwareDocs';

	import SidebarNav, { type NavItem, type PageTab } from '$lib/components/SidebarNav.svelte';
	import HardwareWorkbench from '$lib/components/HardwareWorkbench.svelte';
	import SensorConnectedDialog from '$lib/components/SensorConnectedDialog.svelte';
	import LiveTelemetryBar from '$lib/components/LiveTelemetryBar.svelte';
	import QuickEnvironmentBar from '$lib/components/QuickEnvironmentBar.svelte';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';

	import { Button } from '$lib/components/ui/button/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';

	import CpuIcon from '@lucide/svelte/icons/cpu';
	import ActivityIcon from '@lucide/svelte/icons/activity';
	import PlayIcon from '@lucide/svelte/icons/play';
	import PauseIcon from '@lucide/svelte/icons/pause';
	import PowerIcon from '@lucide/svelte/icons/power';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import UsbIcon from '@lucide/svelte/icons/usb';
	import TerminalIcon from '@lucide/svelte/icons/terminal';
	import CableIcon from '@lucide/svelte/icons/cable';
	import MenuIcon from '@lucide/svelte/icons/menu';
	import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';

	type ConsoleTab = 'serial' | 'i2c';

	const VALID_PAGES: PageTab[] = ['workbench', 'code', 'console', 'environment', 'dashboard'];
	const SIDEBAR_STORAGE_KEY = 'ziggolo:sidebar-collapsed';

	function readPageFromHash(): PageTab {
		if (typeof window === 'undefined') return 'workbench';
		const raw = window.location.hash.replace(/^#/, '') as PageTab;
		return VALID_PAGES.includes(raw) ? raw : 'workbench';
	}

	function readSidebarCollapsed(): boolean {
		if (typeof window === 'undefined') return false;
		try {
			return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';
		} catch {
			return false;
		}
	}

	let activePage = $state<PageTab>(readPageFromHash());
	let activeConsoleTab = $state<ConsoleTab>('serial');
	let tabDirection = $state<1 | -1>(1);
	let sidebarCollapsed = $state(readSidebarCollapsed());
	let mobileMenuOpen = $state(false);
	let docsEverOpened = $state(false);
	let neoHex = $derived(rgbToHex(engine.neoPixel.r, engine.neoPixel.g, engine.neoPixel.b));

	$effect(() => {
		if (docsDialog.isOpen) {
			docsEverOpened = true;
		}
	});

	$effect(() => {
		onboarding.syncHardwareState({
			usbConnected: engine.usbConnected,
			cable1Connected: engine.cable1Connected,
			cable2Connected: engine.cable2Connected,
			lux: engine.env.lux,
		});
	});

	function prefersReducedMotion(): boolean {
		return (
			typeof window !== 'undefined' &&
			window.matchMedia('(prefers-reduced-motion: reduce)').matches
		);
	}

	function pageEnter(_node: Element, { dir = 1 }: { dir?: number } = {}): TransitionConfig {
		if (prefersReducedMotion()) {
			return { duration: 0 };
		}
		return {
			duration: 260,
			easing: cubicOut,
			css: (t, u) =>
				`opacity: ${t}; transform: translate3d(0, ${(u * dir * 14).toFixed(2)}px, 0) scale(${(0.99 + t * 0.01).toFixed(4)});`,
		};
	}

	let navItems = $derived<NavItem[]>([
		{
			id: 'workbench',
			label: 'Hardware',
			subtitle: 'Virtual Hardware Bench',
			badge: !engine.usbConnected
				? 'OFF'
				: engine.bootloaderMode
					? 'UF2'
					: undefined,
			badgeTone: !engine.usbConnected ? 'warn' : 'info',
		},
		{
			id: 'code',
			label: 'MicroZig Code',
			subtitle: 'Zig firmware & live flashing',
			badge: engine.hasUnflashedChanges ? 'Edited' : undefined,
			badgeTone: 'warn',
		},
		{
			id: 'console',
			label: 'Monitoring',
			subtitle: 'Serial logs & I2C traffic',
			badge: engine.lastI2CError && !onboarding.suppressAssemblyFaults ? 'NACK' : undefined,
			badgeTone: 'error',
		},
		{
			id: 'environment',
			label: 'Environment',
			subtitle: 'Lux, temp, humidity & presets',
		},
		{
			id: 'dashboard',
			label: 'Sensor Dashboard',
			subtitle: 'Live charts & telemetry',
		},
	]);

	let activeNavMeta = $derived(navItems.find((n) => n.id === activePage) ?? navItems[0]);

	function selectPage(id: PageTab, syncHash = true) {
		if (id !== activePage) {
			const oldIdx = VALID_PAGES.indexOf(activePage);
			const newIdx = VALID_PAGES.indexOf(id);
			if (oldIdx !== -1 && newIdx !== -1) {
				tabDirection = newIdx > oldIdx ? 1 : -1;
			}
			activePage = id;
		}
		if (syncHash && typeof window !== 'undefined') {
			const targetHash = `#${id}`;
			if (window.location.hash !== targetHash) {
				window.history.pushState(null, '', targetHash);
			}
		}
		mobileMenuOpen = false;
	}

	function navigateTo(page: PageTab, consoleTab?: ConsoleTab) {
		if (consoleTab) {
			activeConsoleTab = consoleTab;
		}
		selectPage(page);
	}

	function toggleSidebarCollapse() {
		sidebarCollapsed = !sidebarCollapsed;
		try {
			window.localStorage.setItem(SIDEBAR_STORAGE_KEY, sidebarCollapsed ? '1' : '0');
		} catch {
			// ignore storage errors
		}
	}

	function openDoc(topic: HardwareDocTopicId) {
		docsDialog.open(topic);
		mobileMenuOpen = false;
	}

	onMount(() => {
		const startedGuided = onboarding.init(engine);
		if (startedGuided && activePage !== 'workbench') {
			selectPage('workbench', false);
		}
		engine.start();
		const onHashChange = () => {
			selectPage(readPageFromHash(), false);
		};
		window.addEventListener('hashchange', onHashChange);
		return () => {
			window.removeEventListener('hashchange', onHashChange);
		};
	});

	onDestroy(() => {
		engine.destroy();
	});
</script>

<ModeWatcher />

<div class="relative flex min-h-screen bg-background text-foreground">
	<!-- Subtle ambient gradient wash -->
	<div
		class="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_12%_0%,rgba(245,158,11,0.08),transparent_42%),radial-gradient(ellipse_at_88%_4%,rgba(56,189,248,0.07),transparent_42%)] dark:bg-[radial-gradient(ellipse_at_12%_0%,rgba(247,164,29,0.09),transparent_40%),radial-gradient(ellipse_at_88%_6%,rgba(56,189,248,0.08),transparent_40%)]"
	></div>

	<SidebarNav
		{navItems}
		{activePage}
		collapsed={sidebarCollapsed}
		mobileOpen={mobileMenuOpen}
		onSelectPage={selectPage}
		onOpenDoc={openDoc}
		onToggleCollapse={toggleSidebarCollapse}
		onCloseMobile={() => (mobileMenuOpen = false)}
	/>

	<!-- MAIN SHELL: TOP BAR + ACTIVE VIEW + FOOTER -->
	<div class="flex min-w-0 flex-1 flex-col">
		<header
			class="sticky top-0 z-20 flex min-h-14 items-center border-b border-border bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75 lg:h-14"
		>
			<div
				class="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-5 lg:flex-nowrap"
			>
				<!-- Left: Mobile Sidebar Toggle + Current Active Page Heading & Subtitle -->
				<div class="flex min-w-0 items-center gap-2.5">
					<Button
						variant="outline"
						size="icon-sm"
						class="lg:hidden"
						onclick={() => (mobileMenuOpen = true)}
						aria-label="Open navigation menu"
					>
						<MenuIcon class="size-4" />
					</Button>
					<div class="min-w-0 overflow-hidden">
						{#key activePage}
							<div
								in:fly={{ y: tabDirection * 10, duration: 220, easing: cubicOut }}
								class="flex items-baseline gap-2.5"
							>
								<h1 class="truncate text-sm font-bold tracking-tight sm:text-base">
									{activeNavMeta.label}
								</h1>
								<span class="hidden truncate text-xs text-muted-foreground md:inline">
									{activeNavMeta.subtitle}
								</span>
							</div>
						{/key}
					</div>
				</div>

				<!-- Right: Live Telemetry Strip + Hardware Controls + Theme Toggle -->
				<div class="flex flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap">
					<LiveTelemetryBar onNavigate={navigateTo} />

					{#if !engine.usbConnected}
						<Button
							variant="default"
							size="sm"
							onclick={() => engine.powerOn()}
							title="Plug in USB-C 5V power to turn on the Feather RP2350"
							class="bg-amber-500 font-semibold text-zinc-950 shadow-sm shadow-amber-500/25 hover:bg-amber-400"
						>
							<PowerIcon class="size-3.5" />
							<span>Power On</span>
						</Button>
					{:else}
						<Button
							variant={engine.running ? 'outline' : 'default'}
							size="sm"
							onclick={() => engine.toggleRunPause()}
							title={engine.running ? 'Pause virtual RP2350' : 'Resume virtual RP2350'}
							class="transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {!engine.running
								? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/25 hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400'
								: ''}"
						>
							<span class="relative flex size-3.5 items-center justify-center">
								<span
									class="absolute inset-0 flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {engine.running
										? 'rotate-0 scale-100 opacity-100'
										: '-rotate-90 scale-50 opacity-0'}"
								>
									<PauseIcon class="size-3.5" />
								</span>
								<span
									class="absolute inset-0 flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {engine.running
										? 'rotate-90 scale-50 opacity-0'
										: 'rotate-0 scale-100 opacity-100'}"
								>
									<PlayIcon class="size-3.5" />
								</span>
							</span>
							<span>{engine.running ? 'Pause' : 'Run'}</span>
						</Button>
					{/if}

					<Button
						variant="outline"
						size="sm"
						disabled={!engine.usbConnected}
						onclick={() => engine.pressReset()}
						title={engine.usbConnected
							? 'Reset Feather RP2350'
							: 'Plug in USB-C power before resetting'}
					>
						<RotateCcwIcon class="size-3.5" />
						<span class="hidden sm:inline">Reset</span>
					</Button>

					{#if engine.serialConnected}
						<Button
							variant="outline"
							size="sm"
							onclick={() => engine.disconnectSerial()}
							class="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
						>
							<span class="size-2 rounded-full bg-emerald-500"></span>
							<span>Disconnect USB</span>
						</Button>
					{:else}
						<Button
							variant="outline"
							size="sm"
							onclick={() => engine.connectSerial()}
							title="Connect a physical Adafruit Feather RP2350 over USB-C using Web Serial API"
							class="border-sky-500/35 bg-sky-500/10 text-sky-700 hover:bg-sky-500/20 dark:text-sky-300"
						>
							<UsbIcon class="size-3.5" />
							<span class="hidden md:inline">Connect USB Serial</span>
							<span class="md:hidden">USB</span>
						</Button>
					{/if}

					<ThemeToggle />
				</div>
			</div>
		</header>

		<!-- Main Content -->
		<main class="mx-auto w-full max-w-[1440px] flex-1 px-4 py-4 sm:px-5 sm:py-5">
			{#key activePage}
				<div in:pageEnter={{ dir: tabDirection }}>
					{#if activePage === 'workbench'}
						<HardwareWorkbench onNavigate={navigateTo} />
					{:else if activePage === 'code'}
						<div class="flex flex-col gap-4">
							<Card.Root class="flex min-h-[600px] flex-col gap-0 overflow-hidden py-0">
								{#await import('$lib/components/MicroZigEditor.svelte') then { default: MicroZigEditor }}
									<MicroZigEditor />
								{/await}
							</Card.Root>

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
											onclick={() => selectPage('environment')}
										>
											<SlidersHorizontalIcon class="size-3" />
											<span>Environment</span>
										</Button>
									</div>
								</Card.Content>
							</Card.Root>
						</div>
					{:else if activePage === 'console'}
						<Card.Root class="flex min-h-[600px] flex-col gap-0 overflow-hidden py-0">
							<Tabs.Root
								value={activeConsoleTab}
								onValueChange={(v) => (activeConsoleTab = v as ConsoleTab)}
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
											<Badge variant="secondary" class="h-4 px-1.5 font-mono text-[10px]">
												{engine.i2cLog.length}
											</Badge>
										</Tabs.Trigger>
									</Tabs.List>
								</div>

								<Tabs.Content value="serial" class="mt-0 flex flex-1 flex-col">
									{#await import('$lib/components/SerialConsole.svelte') then { default: SerialConsole }}
										<SerialConsole />
									{/await}
								</Tabs.Content>
								<Tabs.Content value="i2c" class="mt-0 flex flex-1 flex-col">
									{#await import('$lib/components/I2CBusMonitor.svelte') then { default: I2CBusMonitor }}
										<I2CBusMonitor />
									{/await}
								</Tabs.Content>
							</Tabs.Root>
						</Card.Root>
					{:else if activePage === 'environment'}
						<div class="flex flex-col gap-4">
							{#await import('$lib/components/EnvironmentControls.svelte') then { default: EnvironmentControls }}
								<EnvironmentControls />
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
											onclick={() => selectPage('workbench')}
										>
											<CpuIcon class="size-3" />
											<span>Hardware</span>
										</Button>
										<Button
											variant="outline"
											size="xs"
											onclick={() => selectPage('dashboard')}
										>
											<ActivityIcon class="size-3" />
											<span>Sensor Dashboard</span>
										</Button>
									</div>
								</Card.Content>
							</Card.Root>
						</div>
					{:else}
						<div class="flex flex-col gap-4">
							{#await import('$lib/components/SensorDashboard.svelte') then { default: SensorDashboard }}
								<SensorDashboard />
							{/await}

							<QuickEnvironmentBar idPrefix="dash" />
						</div>
					{/if}
				</div>
			{/key}
		</main>

		<!-- Footer -->
		<footer class="border-t border-border bg-muted/30">
			<div
				class="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-muted-foreground sm:px-5"
			>
				<span>
					Built with
					<a
						href="https://svelte.dev/"
						target="_blank"
						rel="noreferrer"
						class="font-medium text-amber-700 underline-offset-4 hover:underline dark:text-amber-400"
					>
						Svelte 5
					</a>
					&amp;
					<a
						href="https://shadcn-svelte.com/"
						target="_blank"
						rel="noreferrer"
						class="font-medium text-amber-700 underline-offset-4 hover:underline dark:text-amber-400"
					>
						shadcn-svelte
					</a>
					for
					<a
						href="https://microzig.tech/"
						target="_blank"
						rel="noreferrer"
						class="font-medium text-amber-700 underline-offset-4 hover:underline dark:text-amber-400"
					>
						MicroZig
					</a>
					· Inspired by
					<a
						href="https://micropython.org/unicorn/"
						target="_blank"
						rel="noreferrer"
						class="font-medium text-amber-700 underline-offset-4 hover:underline dark:text-amber-400"
					>
						MicroPython on Unicorn
					</a>
				</span>
				<span class="font-mono text-[11px]">
					ADA-6000 Feather RP2350 · ADA-4681 BH1750 · BME280 STEMMA QT · ADA-4210 ×2 ·
					KW-3033 Box
				</span>
			</div>
		</footer>
	</div>
</div>

<!-- Global Guided Sensor Connected Info Popup -->
<SensorConnectedDialog />

<!-- Global Hardware Documentation Pop-up Dialog (lazy-loaded on first open) -->
{#if docsEverOpened}
	{#await import('$lib/components/HardwareDocsDialog.svelte') then { default: HardwareDocsDialog }}
		<HardwareDocsDialog />
	{/await}
{/if}
