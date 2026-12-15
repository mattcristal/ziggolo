<script lang="ts">
	import { tick } from 'svelte';
	import { Dialog, Popover } from 'bits-ui';
	import { engine } from '$lib/sim/engine.svelte';
	import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
	import CpuIcon from '@lucide/svelte/icons/cpu';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import InfoIcon from '@lucide/svelte/icons/info';
	import PauseIcon from '@lucide/svelte/icons/pause';
	import PlayIcon from '@lucide/svelte/icons/play';
	import PowerIcon from '@lucide/svelte/icons/power';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import UsbIcon from '@lucide/svelte/icons/usb';
	import XIcon from '@lucide/svelte/icons/x';

	let { showSimulationControls, onConnected }: {
		showSimulationControls: boolean;
		onConnected: () => void;
	} = $props();

	let dialogOpen = $state(false);
	let chooserCancelled = $state(false);
	let modeButton = $state<HTMLButtonElement | null>(null);
	let popoverOpen = $state(false);
	let returnFocus: HTMLElement | null = null;
	let dialogHeading = $state<HTMLElement | null>(null);

	function setDialogOpen(open: boolean) {
		if (engine.serialConnecting) return;
		dialogOpen = open;
		if (open) chooserCancelled = false;
	}

	async function handleHardwareAction() {
		if (engine.serialDisconnecting) return;
		if (engine.serialConnected) {
			await engine.disconnectSerial();
		} else {
			openConnection();
		}
	}

	async function chooseBoard() {
		if (!engine.serialSupported || engine.serialConnecting) return;
		chooserCancelled = false;
		const result = await engine.connectSerial();
		if (result === 'connected') {
			dialogOpen = false;
			onConnected();
		}
		if (result === 'cancelled') chooserCancelled = true;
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
					<p>You’re receiving data from your USB board. Open Sensor Readings for measurements or Messages for the serial console.</p>
					<p class="text-muted-foreground">The virtual board is paused while you’re connected. Disconnect to pick up where you left off.</p>
				{:else}
					<p>You're using a virtual board and sensors. Everything runs in your browser. No physical hardware is required.</p>
				{/if}
				<Button variant="outline" class="min-h-10" aria-haspopup={engine.serialConnected ? undefined : 'dialog'} disabled={engine.serialDisconnecting} onclick={handleHardwareAction}>
					<UsbIcon aria-hidden="true" />
					{engine.serialDisconnecting ? 'Disconnecting…' : engine.serialConnected ? 'Disconnect real board' : 'Connect a real board'}
				</Button>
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
		<Dialog.Content
			class="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-xl border border-border bg-background text-foreground shadow-2xl"
			onOpenAutoFocus={(event) => {
				event.preventDefault();
				dialogHeading?.focus();
			}}
			onCloseAutoFocus={(event) => {
				event.preventDefault();
				const trigger = returnFocus;
				void tick().then(() => {
					if (trigger?.isConnected && !engine.serialConnected) trigger.focus({ preventScroll: true });
				});
			}}
		>
			<div class="p-5 sm:p-6">
				<div class="flex items-start gap-3">
					<span class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/12 text-amber-800 dark:text-amber-300">
						<UsbIcon class="size-5" />
					</span>
					<div class="min-w-0 flex-1">
						<Dialog.Title bind:ref={dialogHeading} tabindex={-1} class="text-xl font-bold tracking-tight focus:outline-none">
							Connect a real board
						</Dialog.Title>
						<Dialog.Description class="mt-1.5 text-sm leading-relaxed text-muted-foreground">
							Connect a board you own to see readings from its sensors in Sensor Readings. Your virtual setup will be ready when you disconnect.
						</Dialog.Description>
					</div>
					<Dialog.Close
						class={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
						aria-label="Close connection dialog"
						disabled={engine.serialConnecting}
					>
						<XIcon class="size-4" />
					</Dialog.Close>
				</div>

				<div class="mt-5 space-y-4 text-sm leading-relaxed">
					<div>
						<h3 class="font-semibold">What you’ll need</h3>
						<p class="mt-1 text-muted-foreground">
							An Adafruit Feather RP2350 running the Ziggolo firmware (the program on the board), a USB-C cable that carries data, and a BH1750 light sensor or BME280 weather sensor for measurements.
						</p>
					</div>
					<div>
						<h3 class="font-semibold">Browser support</h3>
						<p class="mt-1 text-muted-foreground">Connecting uses Web Serial. Open Ziggolo over HTTPS in a desktop browser that supports it, such as Chrome or Edge.</p>
					</div>
					<a
						href="https://github.com/mattcristal/ziggolo#running-on-real-hardware"
						target="_blank"
						rel="noreferrer"
						class="inline-flex items-center gap-1.5 font-medium text-amber-800 underline underline-offset-4 dark:text-amber-300"
					>
						Real hardware setup guide <ExternalLinkIcon class="size-3.5" />
					</a>
					{#if !engine.serialSupported}
						<p class="rounded-lg bg-muted p-3 text-muted-foreground">
							Web Serial is unavailable in this browser or on this page. You can keep using simulation mode.
						</p>
					{/if}
					<div aria-live="polite">
						{#if engine.serialConnecting}
							<p class="text-muted-foreground">Select your board in the browser’s device chooser.</p>
						{:else if chooserCancelled}
							<p class="text-muted-foreground">No board selected. You can try again or keep using the virtual board.</p>
						{:else if engine.serialError}
							<p class="text-destructive">Couldn’t connect. Check that the board is plugged in and its port is free, then try again.</p>
						{/if}
					</div>
				</div>
			</div>

			<div class="flex flex-wrap justify-end gap-2 border-t border-border bg-muted/30 px-5 py-3 sm:px-6">
				<Dialog.Close
					class={buttonVariants({ variant: 'ghost' })}
					disabled={engine.serialConnecting}
				>
					Keep simulating
				</Dialog.Close>
				<Button
					disabled={!engine.serialSupported}
					aria-disabled={engine.serialConnecting || undefined}
					onclick={chooseBoard}
				>
					<UsbIcon /> {engine.serialConnecting ? 'Connecting…' : 'Choose a USB device'}
				</Button>
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
