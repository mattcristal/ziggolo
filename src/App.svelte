<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { ModeWatcher } from 'mode-watcher';
	import GitBranchIcon from '@lucide/svelte/icons/git-branch';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import XIcon from '@lucide/svelte/icons/x';
	import { coding } from '$lib/learning/coding.svelte';
	import { engine } from '$lib/sim/engine.svelte';
	import { docsDialog } from '$lib/stores/docsDialog.svelte';
	import { onboarding } from '$lib/stores/onboarding.svelte';
	import {
		mainSection,
		readLastPlayground,
		rememberRoute,
		resolveRoute,
		routeHash,
		type AppRoute,
		type ConsoleTab,
		type PageTab,
	} from '$lib/stores/navigation';
	import HardwareModeControls from '$lib/components/HardwareModeControls.svelte';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';
	import WelcomeScreen from '$lib/components/WelcomeScreen.svelte';
	import { Button } from '$lib/components/ui/button/index.js';

	let route = $state<AppRoute>();
	let activeSection = $derived(mainSection(route));
	let playground = $state(readLastPlayground(getStorage()));
	let docsEverOpened = $state(false);
	let hardwareControls = $state<HardwareModeControls>();
	let main: HTMLElement;
	let underline = $state<HTMLSpanElement>();
	let mountedView = $state.raw<object>();
	let focusPending = $state(false);

	// A navigation can finish before the new workspace has downloaded.
	$effect(() => {
		if (!focusPending || !mountedView) return;
		main.querySelector<HTMLElement>('[data-view-heading]')?.focus({ preventScroll: true });
		window.scrollTo(0, 0);
		focusPending = false;
	});

	function slideUnderline(previous: DOMRect) {
		if (!underline || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const next = underline.getBoundingClientRect();
		if (!next.width || Math.abs(previous.top - next.top) > 2) return;
		underline.animate([
			{ transform: `translateX(${previous.left - next.left}px) scaleX(${previous.width / next.width})` },
			{ transform: 'none' }
		], { duration: 200, easing: 'ease-out' });
	}

	$effect(() => {
		if (docsDialog.isOpen) docsEverOpened = true;
	});

	// Guided editors and lessons own separate boards. Only the full simulator polls here.
	let virtualActive = $derived(route?.view === 'playground' &&
		(route.page !== 'code' || coding.mode === 'full'));

	$effect(() => {
		const active = virtualActive;
		untrack(() => engine.setVirtualActive(active));
	});

	function getStorage(): Storage | undefined {
		try {
			return window.localStorage;
		} catch {
			return undefined;
		}
	}

	function navigateTo(page: PageTab, consoleTab?: ConsoleTab) {
		const next: AppRoute = { view: 'playground', page, consoleTab };
		const hash = routeHash(next);
		if (window.location.hash !== hash) window.history.pushState(null, '', hash);
		applyRoute(next);
	}

	function applyRoute(next: AppRoute) {
		const previous = route;
		if (previous && routeHash(previous) === routeHash(next)) return;

		if (next.view === 'playground') playground = next;
		onboarding.activePopup = null;
		docsDialog.close();
		hardwareControls?.closeConnection();
		const from = activeSection !== mainSection(next) && underline?.getBoundingClientRect();
		route = next;
		if (from) void tick().then(() => slideUnderline(from));
		rememberRoute(next, getStorage());

		const samePlaygroundPage = previous?.view === 'playground' && next.view === 'playground'
			&& previous.page === next.page;
		focusPending = !!previous && !samePlaygroundPage && !(next.view === 'reference' && next.term);
	}

	onMount(() => {
		onboarding.load();
		const initial = resolveRoute(window.location.hash, getStorage(), onboarding.completed);
		if (!window.location.hash) window.history.replaceState(null, '', routeHash(initial));
		applyRoute(initial);
		engine.start(virtualActive);

		const syncRoute = () => applyRoute(resolveRoute(window.location.hash, getStorage(), onboarding.completed));
		window.addEventListener('hashchange', syncRoute);
		window.addEventListener('popstate', syncRoute);
		return () => {
			window.removeEventListener('hashchange', syncRoute);
			window.removeEventListener('popstate', syncRoute);
			engine.destroy();
		};
	});
</script>

<ModeWatcher />

<div class="@container/app flex min-h-screen flex-col bg-background text-foreground">
	<a href="#main-content" class="sr-only z-50 rounded-lg bg-background px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2" onclick={(event) => {
		event.preventDefault();
		main.focus();
	}}>Skip to content</a>
	<header class="@max-[19rem]/app:static sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md">
		<div class="mx-auto grid w-full @max-[19rem]/app:flex @max-[19rem]/app:flex-wrap max-w-[1480px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 pt-2 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-x-4 sm:px-6 md:py-2">
			<a href="#welcome" aria-label="Ziggolo welcome" class="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg text-base font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-ring sm:text-lg">
				<span class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-zinc-950">
					<ZapIcon class="size-4 fill-current" aria-hidden="true" />
				</span>
				Ziggolo
			</a>

			<nav aria-label="Main navigation" class="col-span-2 row-start-2 flex flex-wrap items-center gap-1 md:col-span-1 md:col-start-2 md:row-start-1 sm:gap-2">
				{#each [
					{ label: 'Learn', view: 'learn', href: '#learn' },
					{ label: 'Playground', view: 'playground', href: routeHash(playground) },
					{ label: 'Reference', view: 'reference', href: '#reference' },
				] as link (link.view)}
					<a
						href={link.href}
						aria-current={activeSection === link.view ? 'page' : undefined}
						class="relative flex min-h-11 items-center rounded-md px-1.5 text-xs min-[380px]:text-sm font-medium outline-ring hover:text-foreground focus-visible:outline-2 lg:px-3 {activeSection === link.view
							? 'font-semibold text-amber-800 dark:text-amber-300'
							: 'text-muted-foreground'}"
					>
						{link.label}
						{#if activeSection === link.view}
							<span bind:this={underline} class="absolute origin-left inset-x-1.5 bottom-0 h-0.5 rounded-full bg-amber-500 sm:inset-x-3 sm:bottom-1" aria-hidden="true"></span>
						{/if}
					</a>
				{/each}
			</nav>

			<div class="col-start-2 row-start-1 flex items-center justify-end gap-1.5 md:col-start-3 sm:gap-2">
				{#if route?.view !== 'learn'}
				<HardwareModeControls
					bind:this={hardwareControls}
					workshop={route?.view === 'workshop'}
					showSimulationControls={route?.view === 'playground'}
					onConnected={() => {
						if (route?.view === 'workshop' && !engine.blinkConnected) window.location.hash = 'workshop/live';
						else navigateTo(engine.blinkConnected ? 'code' : 'dashboard');
					}}
				/>
				{/if}
				<ThemeToggle />
			</div>
		</div>
	</header>

	<main id="main-content" bind:this={main} tabindex="-1" class="flex flex-1 flex-col outline-none">
		{#if engine.serialConnectionLost}
			<div class="mx-auto mt-3 flex w-[calc(100%-2rem)] max-w-[1400px] items-center justify-between gap-2 rounded-lg bg-muted px-3 py-1.5 text-sm">
				<p role="status">Your real board disconnected. You’re back in simulation mode.</p>
				<Button variant="ghost" size="icon-sm" aria-label="Dismiss disconnection notice" onclick={() => (engine.serialConnectionLost = false)}>
					<XIcon class="size-4" />
				</Button>
			</div>
		{/if}

		{#snippet loading()}
			<p role="status" class="mx-auto p-6 text-muted-foreground">Loading…</p>
		{/snippet}
		{#snippet loadError()}
			<p bind:this={mountedView} data-view-heading tabindex="-1" role="alert" class="mx-auto p-6">
				This page could not load. Check your connection and reload the page.
			</p>
		{/snippet}

		{#if route?.view === 'welcome'}
			<WelcomeScreen bind:this={mountedView} onConnect={(trigger) => hardwareControls?.openConnection(trigger)} />
		{:else if route?.view === 'workshop' && (!route.lesson || route.lesson === 'live')}
			{#await import('$lib/components/learning/Workshop.svelte')}
				{@render loading()}
			{:then { default: Workshop }}
				{#key route.lesson}
					<Workshop bind:this={mountedView} live={route.lesson === 'live'} onConnect={(trigger) => hardwareControls?.openConnection(trigger)} />
				{/key}
			{:catch}
				{@render loadError()}
			{/await}
		{:else if route?.view === 'learn' || route?.view === 'workshop'}
			{#await import('$lib/components/LearningWorkspace.svelte')}
				{@render loading()}
			{:then { default: LearningWorkspace }}
				{#key routeHash(route)}
					<LearningWorkspace bind:this={mountedView} initialLesson={route.lesson} workshop={route.view === 'workshop'} />
				{/key}
			{:catch}
				{@render loadError()}
			{/await}
		{:else if route?.view === 'playground'}
			{#if engine.blinkConnected}
				{#await import('$lib/components/BlinkWorkspace.svelte')}
					{@render loading()}
				{:then { default: BlinkWorkspace }}
					<BlinkWorkspace bind:this={mountedView} />
				{:catch}
					{@render loadError()}
				{/await}
			{:else}
				{#await import('$lib/components/PlaygroundWorkspace.svelte')}
					{@render loading()}
				{:then { default: PlaygroundWorkspace }}
					<PlaygroundWorkspace bind:this={mountedView} {route} {navigateTo} />
				{:catch}
					{@render loadError()}
				{/await}
			{/if}
		{:else if route?.view === 'reference'}
			{#await import('$lib/components/ReferenceWorkspace.svelte')}
				{@render loading()}
			{:then { default: ReferenceWorkspace }}
				<ReferenceWorkspace bind:this={mountedView} term={route.term} />
			{:catch}
				{@render loadError()}
			{/await}
		{/if}
	</main>

	<footer class="border-t border-border">
		<div class="mx-auto flex w-full max-w-[1480px] items-center justify-end px-4 py-3 text-xs text-muted-foreground sm:px-6">
			<a href="https://github.com/mattcristal/ziggolo" target="_blank" rel="noreferrer" class="inline-flex min-h-9 items-center gap-2 rounded-sm font-medium hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring">
				<GitBranchIcon class="size-4" aria-hidden="true" />
				Ziggolo on GitHub
			</a>
		</div>
	</footer>
</div>

{#if docsEverOpened}
	{#await import('$lib/components/HardwareDocsDialog.svelte')}
		<p class="fixed bottom-4 left-4 z-50 rounded-lg bg-background p-4 shadow-lg" role="status">Loading hardware guide…</p>
	{:then { default: HardwareDocsDialog }}
		<HardwareDocsDialog />
	{:catch}
		{#if docsDialog.isOpen}
			<div class="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-lg items-center gap-3 rounded-lg border bg-background p-4 shadow-lg">
				<p role="alert">The hardware guide could not load. Check your connection and reload the page.</p>
				<Button variant="outline" onclick={() => {
					docsDialog.close();
					docsDialog.returnFocus?.focus();
					docsDialog.returnFocus = null;
					docsDialog.engine = undefined;
				}}>Dismiss</Button>
			</div>
		{/if}
	{/await}
{/if}
