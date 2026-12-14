<script lang="ts">
	import { Spring } from 'svelte/motion';
	import { engine } from '$lib/sim/engine.svelte';
	import { HARDWARE_DOC_TOPICS, type HardwareDocTopicId } from '$lib/data/hardwareDocs';
	import { HARDWARE_TOPIC_ICONS } from '$lib/data/hardwareIcons';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';

	import ZapIcon from '@lucide/svelte/icons/zap';
	import CpuIcon from '@lucide/svelte/icons/cpu';
	import ActivityIcon from '@lucide/svelte/icons/activity';
	import CodeIcon from '@lucide/svelte/icons/code-xml';
	import TerminalIcon from '@lucide/svelte/icons/terminal';
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import PanelLeftCloseIcon from '@lucide/svelte/icons/panel-left-close';
	import PanelLeftOpenIcon from '@lucide/svelte/icons/panel-left-open';
	import XIcon from '@lucide/svelte/icons/x';
	import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';

	export type PageTab = 'workbench' | 'code' | 'console' | 'environment' | 'dashboard';
	export type NavBadgeTone = 'default' | 'warn' | 'error' | 'info';

	export interface NavItem {
		id: PageTab;
		label: string;
		subtitle: string;
		badge?: string;
		badgeTone?: NavBadgeTone;
	}

	function navBadgeClass(tone: NavBadgeTone | undefined, active: boolean): string {
		if (tone === 'error') {
			return 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300';
		}
		if (tone === 'warn') {
			return 'border-amber-500/45 bg-amber-500/15 text-amber-800 dark:text-amber-300';
		}
		if (tone === 'info') {
			return 'border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300';
		}
		return active ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200' : '';
	}

	function navDotClass(tone: NavBadgeTone | undefined): string {
		if (tone === 'error') return 'bg-rose-500';
		if (tone === 'warn') return 'bg-amber-500';
		if (tone === 'info') return 'bg-sky-500';
		return 'bg-emerald-500';
	}

	interface Props {
		navItems: NavItem[];
		activePage: PageTab;
		collapsed: boolean;
		mobileOpen: boolean;
		onSelectPage: (id: PageTab) => void;
		onOpenDoc: (topic: HardwareDocTopicId) => void;
		onToggleCollapse: () => void;
		onCloseMobile: () => void;
	}

	let {
		navItems,
		activePage,
		collapsed,
		mobileOpen,
		onSelectPage,
		onOpenDoc,
		onToggleCollapse,
		onCloseMobile,
	}: Props = $props();

	let tabEls: Partial<Record<PageTab, HTMLButtonElement>> = {};
	let indicatorReady = $state(false);
	const indicatorY = new Spring(0, { stiffness: 0.24, damping: 0.72 });
	const indicatorH = new Spring(52, { stiffness: 0.28, damping: 0.78 });

	function registerTab(node: HTMLButtonElement, id: PageTab) {
		tabEls[id] = node;
		if (id === activePage) {
			syncIndicator(!indicatorReady);
		}
		return {
			destroy() {
				if (tabEls[id] === node) {
					delete tabEls[id];
				}
			}
		};
	}

	function syncIndicator(instant = false) {
		const el = tabEls[activePage];
		if (!el) return;
		const top = el.offsetTop;
		const height = el.offsetHeight;
		if (height <= 0) return;
		if (instant) {
			indicatorY.set(top, { instant: true });
			indicatorH.set(height, { instant: true });
			indicatorReady = true;
		} else {
			indicatorY.target = top;
			indicatorH.target = height;
		}
	}

	$effect(() => {
		const _page = activePage;
		const _collapsed = collapsed;
		const raf = requestAnimationFrame(() => {
			syncIndicator(!indicatorReady);
		});
		return () => cancelAnimationFrame(raf);
	});
</script>

<!-- Mobile Sidebar Backdrop -->
{#if mobileOpen}
	<button
		type="button"
		aria-label="Close navigation sidebar"
		class="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
		onclick={onCloseMobile}
	></button>
{/if}

<aside
	class="fixed inset-y-0 left-0 z-50 flex flex-col overflow-x-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:sticky lg:top-0 lg:z-30 lg:h-screen {collapsed
		? 'w-64 lg:w-16'
		: 'w-64'} {mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'}"
>
	<!-- Sidebar Brand Header -->
	<div
		class="flex h-14 shrink-0 items-center justify-between gap-2 overflow-hidden border-b border-sidebar-border px-3 lg:px-4"
	>
		<div
			class="flex min-w-0 items-center {collapsed
				? 'gap-2.5 lg:gap-0'
				: 'gap-2.5'} transition-[gap] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
		>
			<Button
				variant="ghost"
				size="icon-sm"
				class="hidden shrink-0 text-muted-foreground hover:text-foreground lg:inline-flex"
				onclick={onToggleCollapse}
				title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
				aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
			>
				<span class="relative flex size-4 items-center justify-center">
					<span
						class="absolute inset-0 flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {collapsed
							? 'rotate-0 scale-100 opacity-100'
							: '-rotate-90 scale-75 opacity-0'}"
					>
						<PanelLeftOpenIcon class="size-4" />
					</span>
					<span
						class="absolute inset-0 flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {collapsed
							? 'rotate-90 scale-75 opacity-0'
							: 'rotate-0 scale-100 opacity-100'}"
					>
						<PanelLeftCloseIcon class="size-4" />
					</span>
				</span>
			</Button>

			<div
				class="flex min-w-0 items-center gap-2.5 overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {collapsed
					? 'lg:pointer-events-none lg:max-w-0 lg:-translate-x-2 lg:scale-95 lg:opacity-0'
					: 'lg:max-w-[160px] lg:translate-x-0 lg:scale-100 lg:opacity-100'}"
			>
				<div
					class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 text-zinc-950 shadow-sm shadow-amber-500/25"
					aria-hidden="true"
				>
					<ZapIcon class="size-4 fill-current stroke-[2.3]" />
				</div>
				<span class="truncate text-base font-bold tracking-tight">Ziggolo</span>
			</div>
		</div>

		<Button
			variant="ghost"
			size="icon-sm"
			class="lg:hidden"
			onclick={onCloseMobile}
			aria-label="Close sidebar"
		>
			<XIcon class="size-4" />
		</Button>
	</div>

	<!-- Primary Left Navigation -->
	<nav
		class="flex flex-1 flex-col gap-1 overflow-x-hidden overflow-y-auto p-2.5"
		aria-label="Primary workspace navigation"
	>
		<div
			class="overflow-hidden whitespace-nowrap px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {collapsed
				? 'pb-1 pt-0.5 lg:max-h-0 lg:py-0 lg:opacity-0'
				: 'max-h-6 pb-1 pt-0.5 opacity-100'}"
		>
			Workspace
		</div>

		<div class="relative flex flex-col gap-1">
			{#if indicatorReady}
				<div
					class="pointer-events-none absolute inset-x-0 top-0 z-0 rounded-lg border border-amber-500/35 bg-amber-500/12 shadow-2xs"
					style="transform: translate3d(0, {indicatorY.current.toFixed(1)}px, 0); height: {indicatorH.current.toFixed(1)}px;"
					aria-hidden="true"
				>
					<span
						class="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.55)]"
					></span>
				</div>
			{/if}

			{#each navItems as item (item.id)}
				{@const active = activePage === item.id}
				<button
					type="button"
					use:registerTab={item.id}
					aria-current={active ? 'page' : undefined}
					title={collapsed ? item.label : undefined}
					onclick={() => onSelectPage(item.id)}
					class="group relative z-10 flex w-full items-center rounded-lg border px-2 py-2 text-left transition-[color,background-color,gap] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {collapsed
						? 'gap-2.5 lg:gap-0'
						: 'gap-2.5'} {active
						? 'border-transparent text-foreground'
						: 'border-transparent text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground'}"
				>
					<span
						class="relative flex size-7 shrink-0 items-center justify-center rounded-md transition-all duration-200 {active
							? 'scale-105 bg-amber-500/20 text-amber-700 dark:text-amber-300'
							: 'bg-muted/70 text-muted-foreground group-hover:scale-105 group-hover:text-foreground'}"
					>
						{#if item.id === 'workbench'}
							<CpuIcon class="size-4" />
						{:else if item.id === 'code'}
							<CodeIcon class="size-4" />
						{:else if item.id === 'console'}
							<TerminalIcon class="size-4" />
						{:else if item.id === 'environment'}
							<SlidersHorizontalIcon class="size-4" />
						{:else}
							<ActivityIcon class="size-4" />
						{/if}
						{#if item.badge && collapsed}
							<span
								class="absolute -top-0.5 -right-0.5 hidden size-2 rounded-full ring-2 ring-sidebar lg:block {navDotClass(item.badgeTone)}"
							></span>
						{/if}
					</span>

					<div
						class="min-w-0 flex-1 overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {collapsed
							? 'lg:pointer-events-none lg:max-w-0 lg:-translate-x-2 lg:opacity-0'
							: 'lg:max-w-[180px] lg:translate-x-0 lg:opacity-100'}"
					>
						<div class="flex items-center justify-between gap-1.5">
							<span class="truncate text-xs font-semibold sm:text-[13px]">
								{item.label}
							</span>
							{#if item.badge}
								<Badge
									variant="outline"
									class="h-4 px-1.5 font-mono text-[10px] font-semibold {navBadgeClass(item.badgeTone, active)}"
								>
									{item.badge}
								</Badge>
							{/if}
						</div>
						<div class="truncate text-[11px] text-muted-foreground">
							{item.subtitle}
						</div>
					</div>
				</button>
			{/each}
		</div>

		<Separator class="my-2.5" />

		<!-- Hardware Docs Quick Launchers -->
		<div
			class="flex items-center justify-between overflow-hidden whitespace-nowrap px-2 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {collapsed
				? 'pb-1 lg:max-h-0 lg:pb-0 lg:opacity-0'
				: 'max-h-6 pb-1 opacity-100'}"
		>
			<span class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
				Hardware Docs
			</span>
			<BookOpenIcon class="size-3 shrink-0 text-muted-foreground" />
		</div>

		<div class="flex flex-col gap-1">
			{#each HARDWARE_DOC_TOPICS as topic}
				{@const iconMeta = HARDWARE_TOPIC_ICONS[topic.id]}
				{@const TopicIcon = iconMeta.icon}
				<button
					type="button"
					title={collapsed ? `Docs: ${topic.shortLabel}` : `Open ${topic.title} popup`}
					onclick={() => onOpenDoc(topic.id)}
					class="flex w-full items-center rounded-lg px-2 py-1 text-left text-xs text-muted-foreground transition-[color,background-color,gap] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-sidebar-accent hover:text-foreground {collapsed
						? 'gap-2 lg:gap-0'
						: 'gap-2'}"
				>
					<span class="flex size-7 shrink-0 items-center justify-center">
						<TopicIcon class="size-3.5 {iconMeta.colorClass}" />
					</span>

					<span
						class="min-w-0 truncate font-medium whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {collapsed
							? 'lg:pointer-events-none lg:max-w-0 lg:-translate-x-2 lg:opacity-0'
							: 'lg:max-w-[160px] lg:translate-x-0 lg:opacity-100'}"
					>
						{topic.shortLabel}
					</span>
				</button>
			{/each}
		</div>
	</nav>

	<!-- Sidebar Footer (Live status) -->
	<div class="border-t border-sidebar-border p-2.5">
		<div
			class="flex items-center rounded-lg bg-muted/50 px-2 py-1.5 text-[11px] transition-[gap] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {collapsed
				? 'gap-1.5 lg:gap-0'
				: 'gap-1.5'}"
			title="{!engine.usbConnected
				? 'Unpowered'
				: engine.bootloaderMode
					? 'UF2 Bootloader'
					: engine.serialConnected
						? 'USB Serial Live'
						: engine.running
							? 'Sim Running'
							: 'Paused'} · {engine.usbConnected
				? `${engine.parsedConfig.pollIntervalMs}ms`
				: '0V'}"
		>
			<span class="flex size-7 shrink-0 items-center justify-center">
				<span
					class="size-2.5 shrink-0 rounded-full {!engine.usbConnected
						? 'bg-muted-foreground/35'
						: engine.bootloaderMode
							? 'bg-sky-400 shadow-[0_0_6px_#38bdf8]'
							: engine.running
								? 'bg-emerald-500 shadow-[0_0_6px_#10b981]'
								: 'bg-muted-foreground/40'}"
				></span>
			</span>
			<div
				class="flex min-w-0 flex-1 items-center justify-between gap-2 overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {collapsed
					? 'lg:pointer-events-none lg:max-w-0 lg:-translate-x-2 lg:opacity-0'
					: 'lg:max-w-[180px] lg:translate-x-0 lg:opacity-100'}"
			>
				<span class="truncate font-medium text-foreground">
					{!engine.usbConnected
						? 'Unpowered'
						: engine.bootloaderMode
							? 'UF2 Bootloader'
							: engine.serialConnected
								? 'USB Serial Live'
								: engine.running
									? 'Sim Running'
									: 'Paused'}
				</span>
				<span class="shrink-0 font-mono text-[10px] text-muted-foreground">
					{engine.usbConnected ? `${engine.parsedConfig.pollIntervalMs}ms` : 'OFF'}
				</span>
			</div>
		</div>
	</div>
</aside>
