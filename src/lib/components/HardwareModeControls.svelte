<script lang="ts">
	import BoardJourney from './BoardJourney.svelte';
	import { tick } from 'svelte';
	import { Dialog, Popover } from 'bits-ui';
	import { engine } from '$lib/sim/engine.svelte';
	import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
	import CpuIcon from '@lucide/svelte/icons/cpu';
	import InfoIcon from '@lucide/svelte/icons/info';
	import PauseIcon from '@lucide/svelte/icons/pause';
	import PlayIcon from '@lucide/svelte/icons/play';
	import PowerIcon from '@lucide/svelte/icons/power';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import UsbIcon from '@lucide/svelte/icons/usb';

	let { workshop = false, showSimulationControls, onConnected }: {
		showSimulationControls: boolean;
		workshop?: boolean;
		onConnected: () => void;
	} = $props();

	let dialogOpen = $state(false);
	let modeButton = $state<HTMLButtonElement | null>(null);
	let popoverOpen = $state(false);
	let returnFocus: HTMLElement | null = null;

	function restoreFocus() {
		if (returnFocus?.isConnected && !engine.serialConnected) returnFocus.focus({ preventScroll: true });
	}

	function setDialogOpen(open: boolean) {
		if (engine.serialConnecting) return;
		dialogOpen = open;
	}

	async function handleHardwareAction() {
		if (engine.serialDisconnecting) return;
		if (engine.serialConnected) {
			await engine.disconnectSerial();
		} else {
			openConnection();
		}
	}

	export function openConnection(trigger?: HTMLElement) {
		popoverOpen = false;
		returnFocus = trigger ?? modeButton;
		setDialogOpen(true);
	}

	export function closeConnection() {
		popoverOpen = false;
		setDialogOpen(false);
	}
</script>

<div class="flex flex-wrap items-center gap-x-1.5 gap-y-1">
	<Popover.Root bind:open={popoverOpen}>
		<Popover.Trigger
			bind:ref={modeButton}
			aria-label={engine.serialConnected ? 'Connection mode: Real hardware connected' : 'Connection mode: Simulation mode'}
			class={buttonVariants({ variant: 'ghost', size: 'sm', class: engine.serialConnected
				? 'gap-1.5 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
				: 'gap-1.5 bg-muted text-foreground' })}
		>
			{#if engine.serialConnected}
				<UsbIcon class="size-3.5" />
			{:else}
				<CpuIcon class="size-3.5" />
			{/if}
			<span aria-live="polite">{engine.serialConnected ? 'Real board' : 'Simulation'}</span>
			<InfoIcon class="hidden size-3.5 opacity-65 sm:block" aria-hidden="true" />
		</Popover.Trigger>
		<Popover.Portal>
			<Popover.Content
				align="end"
				sideOffset={8}
				class="z-40 w-80 max-w-[calc(100vw-1.5rem)] space-y-3 rounded-xl border border-border bg-popover p-4 text-sm text-popover-foreground shadow-lg"
			>
				{#if engine.serialConnected}
					{#if engine.blinkConnected}
						<p>Board only · <a href="#code" class="underline" onclick={() => popoverOpen = false}>Open Blink LED</a> to follow the red light over USB.</p>
					{:else}
						<p>You’re receiving data from your USB board. Open Dashboard for measurements or Messages for the serial console.</p>
					{/if}
					<p class="text-muted-foreground">The virtual board is paused while you’re connected. Disconnect to pick up where you left off.</p>
				{:else}
					<p>You're using a virtual board and sensors. Everything runs in your browser. No physical hardware is required.</p>
				{/if}
				<Button variant="outline" class="min-h-10" aria-haspopup={engine.serialConnected ? undefined : 'dialog'} disabled={engine.serialDisconnecting} onclick={handleHardwareAction}>
					<UsbIcon aria-hidden="true" />
					{engine.serialDisconnecting ? 'Disconnecting…' : engine.serialConnected ? 'Disconnect real board' : 'Connect a real board'}
				</Button>
				<BoardJourney />
				{#if showSimulationControls && !engine.serialConnected}
					<details class="border-t border-border pt-3">
						<summary class="w-fit cursor-pointer rounded-sm font-medium hover:text-foreground">Simulation controls</summary>
						<div class="mt-3 flex flex-wrap gap-2">
							{#if engine.usbConnected}
								<Button variant="outline" size="sm" class={engine.running ? '' : 'motion-confirm'} onclick={() => engine.toggleRunPause()}>
									{#if engine.running}<PauseIcon />{:else}<PlayIcon />{/if}
									{engine.running ? 'Pause' : 'Run'}
								</Button>
								<Button variant="outline" size="sm" onclick={() => engine.pressReset()}>
									<RotateCcwIcon /> Reset
								</Button>
							{:else}
								<Button variant="outline" size="sm" onclick={() => engine.powerOn()}>
									<PowerIcon /> Power on virtual board
								</Button>
							{/if}
							{#if !engine.usbConnected || !engine.cable1Connected || !engine.cable2Connected}
								<Button variant="outline" size="sm" onclick={() => engine.powerAndConnectAll()}>
									<UsbIcon /> Power and connect all
								</Button>
							{/if}
						</div>
					</details>
				{/if}
			</Popover.Content>
		</Popover.Portal>
	</Popover.Root>
</div>

<Dialog.Root bind:open={() => dialogOpen, setDialogOpen}>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs" />
		{#if dialogOpen}
			{#await import('./BoardSetup.svelte')}
				{@render setupStatus(false)}
			{:then { default: BoardSetup }}
				<BoardSetup {workshop} {onConnected} {restoreFocus} close={() => setDialogOpen(false)} />
			{:catch}
				{@render setupStatus(true)}
			{/await}
		{/if}
	</Dialog.Portal>
</Dialog.Root>

{#snippet setupStatus(failed: boolean)}
	<Dialog.Content
		class="fixed top-1/2 left-1/2 z-50 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-2xl border bg-background p-6 shadow-2xl"
		onCloseAutoFocus={(event) => {
			event.preventDefault();
			void tick().then(() => { if (!dialogOpen) restoreFocus(); });
		}}
	>
		<Dialog.Title class="font-semibold">Connect a real board</Dialog.Title>
		<Dialog.Description role={failed ? 'alert' : 'status'}>
			{failed ? 'Board setup could not load. Check your connection and reload the page.' : 'Loading board setup…'}
		</Dialog.Description>
		<Dialog.Close class={buttonVariants({ variant: 'outline' })}>Close</Dialog.Close>
	</Dialog.Content>
{/snippet}
