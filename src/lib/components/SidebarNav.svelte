<script lang="ts" module>
	import type { PageTab } from '$lib/stores/navigation';
	import CpuIcon from '@lucide/svelte/icons/cpu';
	import ActivityIcon from '@lucide/svelte/icons/activity';
	import CodeIcon from '@lucide/svelte/icons/code-xml';
	import TerminalIcon from '@lucide/svelte/icons/terminal';
	import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';

	export const playgroundItems = {
		workbench: { label: 'My Board', subtitle: 'Build a circuit on your virtual board', icon: CpuIcon },
		code: { label: 'Code Editor', subtitle: 'Edit MicroZig firmware for the simulator', icon: CodeIcon },
		console: { label: 'Messages', subtitle: 'Inspect serial messages and I2C traffic', icon: TerminalIcon },
		environment: { label: 'Environment', subtitle: 'Change the conditions around your virtual sensors', icon: SlidersHorizontalIcon },
		dashboard: { label: 'Dashboard', subtitle: 'Track sensor data over time', icon: ActivityIcon },
	} as const satisfies Record<PageTab, { label: string; subtitle: string; icon: typeof CpuIcon }>;
</script>

<script lang="ts">
	import { PLAYGROUND_PAGES, playgroundPath } from '$lib/stores/navigation';
	import { engine } from '$lib/sim/engine.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import PanelLeftCloseIcon from '@lucide/svelte/icons/panel-left-close';
	import PanelLeftOpenIcon from '@lucide/svelte/icons/panel-left-open';

	let { activePage }: { activePage: PageTab } = $props();

	const storageKey = 'ziggolo:sidebar-collapsed';

	function readCollapsed() {
		try {
			return localStorage.getItem(storageKey) === '1';
		} catch {
			return false;
		}
	}

	let collapsed = $state(readCollapsed());
	let boardStatus = $derived(engine.serialConnected ? 'USB link active'
		: !engine.usbConnected ? 'Virtual board off'
		: engine.bootloaderMode ? 'Virtual bootloader'
		: engine.running ? 'Virtual board running' : 'Virtual board paused');

	function toggleCollapse() {
		collapsed = !collapsed;
		try {
			localStorage.setItem(storageKey, collapsed ? '1' : '0');
		} catch {
			// Collapse remains available for the current view.
		}
	}
</script>

<nav aria-label="Playground tools" class="min-w-0 border-b border-border pb-2 lg:sticky lg:top-22 lg:self-start lg:border-b-0 lg:pb-0 {collapsed ? 'lg:w-12' : 'lg:w-47'}">
	<div class="mb-2 hidden items-center justify-between lg:flex {collapsed ? 'justify-center' : ''}">
		{#if !collapsed}<span class="pl-2.5 text-sm font-semibold">Playground tools</span>{/if}
		<Button variant="ghost" size="icon-sm" class="text-muted-foreground" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onclick={toggleCollapse}>
			{#if collapsed}<PanelLeftOpenIcon aria-hidden="true" />{:else}<PanelLeftCloseIcon aria-hidden="true" />{/if}
		</Button>
	</div>

	<ul class="flex flex-wrap gap-1 lg:flex-col" role="list">
		{#each PLAYGROUND_PAGES as page (page)}
			{@const item = playgroundItems[page]}
			{@const active = activePage === page}
			{@const status = page === 'code' && engine.hasUnflashedChanges ? 'Unflashed edits'
				: page === 'console' && !engine.serialConnected && engine.lastI2CError ? 'I2C error'
				: null}
			<li>
				<a
					href={playgroundPath(page)}
					aria-current={active ? 'page' : undefined}
					title={status ? `${item.label} · ${status}` : collapsed ? item.label : undefined}
					class="flex min-h-10 items-center gap-2 rounded-lg px-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring {active ? 'bg-amber-500/15 text-amber-900 dark:text-amber-300' : 'text-muted-foreground hover:bg-muted hover:text-foreground'} {collapsed ? 'lg:justify-center' : ''}"
				>
					<item.icon class="hidden size-4 shrink-0 sm:block" aria-hidden="true" />
					<span class={collapsed ? 'lg:sr-only' : ''}>{item.label}</span>
					{#if status}
						<span class="size-1.5 shrink-0 rounded-full bg-amber-600 dark:bg-amber-400" aria-hidden="true"></span>
						<span class="sr-only">{status}</span>
					{/if}
				</a>
			</li>
		{/each}
	</ul>

	{#if !collapsed}
		<p class="mt-3 hidden items-center gap-2 px-2.5 py-2 text-xs text-muted-foreground lg:flex">
			<span class="size-1.5 shrink-0 rounded-full {engine.serialConnected || engine.running ? 'bg-emerald-500' : 'bg-muted-foreground'}" aria-hidden="true"></span>
			{boardStatus}
		</p>
	{/if}
</nav>
