<script lang="ts">
	import { tick } from 'svelte';
	import { Dialog } from 'bits-ui';
	import XIcon from '@lucide/svelte/icons/x';
	import UsbIcon from '@lucide/svelte/icons/usb';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import { Button, buttonVariants } from './ui/button/index.js';
	import { engine, ZiggoloEngine } from '$lib/sim/engine.svelte';
	import { provideEngine } from '$lib/sim/context';
	import BlinkStatus from './BlinkStatus.svelte';
	import { blinkFile, boardReadings, firmwareFile, lightAddresses, weatherAddresses, steps } from '$lib/data/boardSetup';
	import HardwareWorkbench from './HardwareWorkbench.svelte';

	let { workshop = false, close, onConnected, restoreFocus }: {
		close: () => void;
		workshop?: boolean;
		onConnected: () => void;
		restoreFocus: () => void;
	} = $props();

	// The wiring diagram must never switch cables or power on the learner's simulator.
	const diagram = provideEngine(new ZiggoloEngine(true));
	diagram.usbConnected = false;
	let step = $state(engine.serialConnected ? 6 : 1);
	let second = $state(false);
	let light = $state(true);
	let weather = $state(true);
	let bh = $state<typeof lightAddresses[number]>('23');
	let bme = $state<typeof weatherAddresses[number]>('77');
	let cancelled = $state(false);
	let heading: HTMLElement;
	let instructions: HTMLDivElement;
	let now = $state(Date.now());
	let boardOnly = $derived(!light && !weather);
	let blink = $derived(engine.serialConnected ? engine.blinkConnected : boardOnly);
	let count = $derived(blink ? steps.length - 1 : steps.length);
	let position = $derived(blink && step > 1 ? step - 1 : step);
	let file = $derived(boardOnly ? blinkFile : firmwareFile(light ? bh : '23', weather ? bme : '77'));
	let readings = $derived(boardReadings(engine.latest, now));

	$effect(() => {
		if (step !== 6) return;
		const timer = setInterval(() => now = Date.now(), 1000);
		return () => clearInterval(timer);
	});

	async function go(next: number, nextCable = false) {
		step = next;
		second = nextCable;
		cancelled = false;
		diagram.usbConnected = step === 4;
		await tick();
		heading?.focus({ preventScroll: true });
		instructions?.scrollTo(0, 0);
	}

	async function chooseBoard() {
		if (!engine.serialSupported || engine.serialConnecting) return;
		cancelled = false;
		const result = await engine.connectSerial(boardOnly);
		if (result === 'connected') void go(6);
		cancelled = result === 'cancelled';
	}
</script>

<Dialog.Content
	class="fixed top-1/2 left-1/2 z-50 flex flex-col max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border bg-background text-foreground shadow-2xl"
	onOpenAutoFocus={(event) => { event.preventDefault(); heading.focus(); }}
	onCloseAutoFocus={(event) => { event.preventDefault(); void tick().then(restoreFocus); }}
>
	<div bind:this={instructions} class="overflow-y-auto overscroll-contain space-y-4 p-4 text-sm leading-relaxed sm:p-6">
		<div class="flex items-center justify-between gap-2">
			<Dialog.Title class="flex items-center gap-2 font-semibold">
				<UsbIcon class="size-4 text-amber-700 dark:text-amber-400" /> Connect a real board
			</Dialog.Title>
			<Dialog.Close class={buttonVariants({ variant: 'ghost', size: 'icon-sm' })} aria-label="Close connection dialog" disabled={engine.serialConnecting}>
				<XIcon />
			</Dialog.Close>
		</div>
		<div class="flex gap-1" aria-hidden="true">
			{#each Array(count) as _, i}
				<span class="h-1 flex-1 rounded-full {i < position ? 'bg-amber-500' : 'bg-muted'}"></span>
			{/each}
		</div>
		<div>
			<Dialog.Description class="text-xs font-medium text-muted-foreground">Step {position} of {count}</Dialog.Description>
			<h2 bind:this={heading} tabindex="-1" class="mt-1 text-xl font-bold tracking-tight outline-none sm:text-2xl">
				<span class="sr-only">Step {position}. </span>{blink && step === 6 ? 'Check the red LED' : steps[step - 1]}
			</h2>
		</div>

		{#if step === 1 || step === 2 || step === 4}
			<div class="diagram mx-auto rounded-xl bg-[#0c1320] p-2 [--bench-grid:#94a3b81c] [--bench-mat:#0c1320]" class:compact={step === 4 || boardOnly} inert>
				<HardwareWorkbench variant="preview" setup={{ light, weather, highlight: step === 1 ? 'kit' : step === 4 ? 'buttons' : second ? 'second' : 'first' }} />
			</div>
		{/if}

		{#if step === 1}
			<p>Use an Adafruit Feather RP2350 with HSTX, a USB-C data cable and a computer with desktop Chrome or Edge.</p>
			{#if !engine.serialSupported}
				<p class="text-muted-foreground">Web Serial is unavailable here. You can follow the guide, then switch to a supported desktop browser to connect.</p>
			{/if}
			<fieldset class="space-y-1">
				<legend class="mb-1 font-semibold">{workshop ? 'Keep both sensors selected for the workshop' : 'What are you connecting?'}</legend>
				<label class="choice"><input type="checkbox" checked={boardOnly} onchange={(event) => { light = weather = !event.currentTarget.checked; }} /> Board only · Blink LED</label>
				<label class="choice"><input type="checkbox" bind:checked={light} /> BH1750 light sensor</label>
				<label class="choice"><input type="checkbox" bind:checked={weather} /> BME280 weather sensor</label>
			</fieldset>
			<p aria-live="polite" class="text-muted-foreground">
				{#if light || weather}You’ll need {light && weather ? 'two STEMMA QT cables' : 'one STEMMA QT cable'} to carry power and readings.
				{:else}No sensors or extra cables needed. Blink switches the Feather’s red LED on and off.{/if}
			</p>
			<Button variant="link" class="h-auto whitespace-normal p-0 text-left" onclick={() => go(5)}>Already installed Ziggolo? Skip to USB</Button>
		{:else if step === 2}
			<p>Unplug USB and any battery before wiring. Find the four-pin socket marked STEMMA QT.</p>
			{#if second}
				<p>Plug the second cable into the free socket on the <strong>BH1750</strong>. Connect the other end to the <strong>BME280</strong>.</p>
				<p class="text-muted-foreground">Both sensors share the same wires. Each has its own address so the board can tell them apart.</p>
			{:else}
				<p>Connect the <strong>Feather</strong> to either socket on the <strong>{light ? 'BH1750 light' : 'BME280 weather'} sensor</strong> with a STEMMA QT cable. The yellow outline shows both ends.</p>
				<p class="text-muted-foreground">Line up the plug with the socket. If it resists, turn it over and try again.</p>
			{/if}
		{:else if step === 3}
			{#if boardOnly}
				<p>Blink is the only program for the board by itself. It turns the red light on for half a second and off for half a second. Each change travels over USB so you can follow along here.</p>
			{:else}
				<p>Firmware is the program that runs on your Feather. It reads the sensors and sends measurements over USB. The website’s Flash &amp; Run button only programs the simulator.</p>
				<p>Use the defaults for unmodified Adafruit sensors. Each sensor has a number called an address so the board can ask it for readings.</p>
				<details>
					<summary>Check or change sensor addresses</summary>
					{#if weather}
						<label class="font-semibold" for="weather-address">BME280 address</label>
						<select id="weather-address" bind:value={bme}>
							<option value="77">0x77 · Adafruit default</option>
							<option value="76">0x76 · SDO low</option>
						</select>
						<p class="text-muted-foreground">Use 0x77 for an unmodified Adafruit board. The simulator uses 0x76. Choose 0x76 if its ADDR jumper is closed or your sensor lists 0x76.</p>
					{/if}
					{#if light}
						<label class="font-semibold" for="light-address">BH1750 address</label>
						<select id="light-address" bind:value={bh}>
							<option value="23">0x23 · Default</option>
							<option value="5c">0x5C · ADDR high</option>
						</select>
					{/if}
				</details>
			{/if}
			<Button href={'./firmware/' + file} download={file} class="ziggolo-primary min-h-11"><DownloadIcon /> Download {file}</Button>
			<details>
				<summary>Build it yourself with Zig</summary>
				<ol>
					<li>Install <a href="https://ziglang.org/download/" target="_blank" rel="noreferrer">Zig 0.17.1</a>. Add its folder to your PATH and check that <code>zig version</code> prints 0.17.1.</li>
					<li>Open a terminal and get the project with Git.
						<pre>git clone https://github.com/mattcristal/ziggolo.git{'\n'}cd ziggolo/firmware</pre>
					</li>
					{#if !boardOnly}
						<li>In <code>src/main.zig</code>, set <code>BH1750_ADDR</code> to 0x{light ? bh : '23'} and <code>BME280_ADDR</code> to 0x{weather ? bme : '77'}. You can also change the polling interval and light and temperature limits.</li>
					{/if}
					<li>Run these commands. The first build may download MicroZig.
						<pre>zig test src/status.zig{'\n'}zig build{boardOnly ? ' -Dblink=true' : ''}</pre>
					</li>
					<li>Use <code>zig-out/firmware/{boardOnly ? blinkFile : 'ziggolo.uf2'}</code> in the next step. Rebuild and reinstall after changing the code.</li>
				</ol>
				<a class="underline" href="https://github.com/mattcristal/ziggolo#running-on-real-hardware" target="_blank" rel="noreferrer">Read the hardware reference on GitHub</a>
			</details>
		{:else if step === 4}
			<p class="rounded-lg bg-amber-500/10 p-3 font-medium text-amber-900 dark:text-amber-200">Installing replaces the current program. Back up anything you want to keep first.</p>
			<ol>
				<li>Connect the Feather to your computer with the USB-C data cable.</li>
				<li>Hold <strong>Boot</strong> (right). Tap <strong>Reset</strong> (left), then release Boot.</li>
				<li>Open the new <strong>RP2350</strong> drive on your computer. Copy <strong>{file}</strong> or your own build onto it.</li>
				<li>The drive disappears as the board restarts. Look for the blinking red light near USB.</li>
			</ol>
			<details><summary>No RP2350 drive?</summary>Hold Boot while plugging in USB. Try a different data cable or USB port if the drive still doesn’t appear.</details>
		{:else if step === 5}
			<p>Plug in the Feather running Ziggolo. When the red light blinks, choose <strong>Feather RP2350 Sensor Hub</strong> or the serial port that appeared when you plugged it in. Confirm in your browser.{#if boardOnly} Blink uses this same USB name without sensors.{/if}</p>
			<p class="text-muted-foreground">Your virtual board pauses while connected. Disconnect to resume your simulation.</p>
			<details><summary>Can’t find the board?</summary>Use a data cable. If the RP2350 drive is visible, finish installing the firmware first. Close any other tab or app using the port.</details>
			<div role="status">
				{#if !engine.serialSupported}
					Web Serial is unavailable here. Open Ziggolo over HTTPS or localhost in desktop Chrome or Edge. You can keep simulating in this browser.
				{:else if cancelled}
					No board selected. You can try again.
				{:else if engine.serialError}
					Couldn’t open the port. Close other serial monitors and reconnect the cable.
				{:else if engine.serialConnecting}
					Choose the board in your browser.
				{/if}
			</div>
		{:else if !engine.serialConnected}
			<p role="alert">The board disconnected. Check the USB cable and choose the board again.</p>
		{:else if blink}
			<BlinkStatus />
		{:else}
			<p role="status">
				{#if !readings || readings.stale}
					USB connected. {readings ? 'Readings have paused.' : 'Waiting for the first reading.'} If this continues, check that you chose the right port and installed the Ziggolo firmware.
				{:else}
					USB connected. The board is sending data.
				{/if}
			</p>
			{#if readings && !readings.stale}
				<dl class="divide-y rounded-xl bg-muted px-4 font-medium tabular-nums">
					<div><dt>BH1750 · Light</dt><dd>{readings.light === null ? 'No reading' : readings.light.toFixed(1) + ' lux'}</dd></div>
					<div><dt>BME280 · Temperature</dt><dd>{readings.weather === null ? 'No reading' : readings.weather.toFixed(1) + ' °C'}</dd></div>
				</dl>
				{#if readings.light !== null}
					<p>Cover the light sensor. Less light means fewer lux. With the downloaded program, the colored light turns purple below 80 lux unless the temperature reaches 28 °C.</p>
				{:else if readings.weather !== null}
					<p>Hold your palm near the weather sensor. Warm air from your hand can raise the temperature reading.</p>
				{/if}
				{#if (weather && readings.weather === null) || (light && readings.light === null)}
					<p class="text-muted-foreground">Missing an expected reading? Disconnect and remove power before checking the cables. Check the sensor addresses in step 3 and reinstall if they changed.</p>
				{/if}
			{/if}
		{/if}
	</div>
	<footer class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t bg-muted/30 px-3 py-3 sm:px-6">
		{#if step === 1}
			<Button variant="ghost" onclick={close}>Keep simulating</Button>
		{:else if step === 6 && engine.serialConnected}
			<Button variant="ghost" disabled={engine.serialDisconnecting} onclick={async () => { await engine.disconnectSerial(); await go(5); }}>Disconnect</Button>
		{:else}
			<Button variant="ghost" disabled={engine.serialConnecting} onclick={() => go(boardOnly && step === 3 ? 1 : second ? 2 : step - 1, step === 3 && light && weather)}>Back</Button>
		{/if}
		{#if step === 6 && engine.serialConnected}
			<Button class="ziggolo-primary min-h-11" onclick={() => { close(); onConnected(); }}>{blink ? 'Open Blink LED' : workshop ? 'Test my sensors' : 'Open Sensor Readings'}</Button>
		{:else if step >= 5}
			<Button class="ziggolo-primary min-h-11" disabled={!engine.serialSupported || engine.serialConnecting} onclick={chooseBoard}><UsbIcon /> {engine.serialConnecting ? 'Connecting…' : 'Choose a USB device'}</Button>
		{:else if step === 1 && boardOnly}
			<Button class="ziggolo-primary min-h-11" onclick={() => go(3)}>Get Blink</Button>
		{:else if step === 2 && light && weather && !second}
			<Button class="ziggolo-primary min-h-11" onclick={() => go(2, true)}>Next cable</Button>
		{:else}
			<Button variant={step === 3 ? 'outline' : 'default'} class={step === 3 ? 'min-h-11' : 'ziggolo-primary min-h-11'} onclick={() => go(step + 1)}>
				{['', 'Start wiring', 'Get firmware', 'I have the file', 'Connect over USB'][step]}
			</Button>
		{/if}
	</footer>
</Dialog.Content>

<style>
	@media (max-width: 380px) {
		footer :global(button:last-child) { flex: 1; }
		footer :global(button:first-child) { padding-inline: .5rem; }
	}
	.compact { max-width: 24rem; }
	.diagram :global(.sensor-readout),
	.diagram :global(.sensor-readout + .tiny-silk),
	.diagram :global(g:has(> .addr-text)) { display: none; }
	.choice, dl div { display: flex; align-items: center; gap: .75rem; min-height: 2.75rem; }
	dl div { justify-content: space-between; flex-wrap: wrap; }
	.choice, summary { cursor: pointer; }
	input { width: 1.1rem; height: 1.1rem; accent-color: var(--primary); }
	select { display: block; width: 100%; background: var(--background); border: 1px solid var(--border); padding: .65rem; border-radius: .6rem; margin-top: .25rem; }
	summary { font-weight: 600; padding-block: .5rem; }
	ol { list-style: decimal; padding-left: 1.25rem; overflow-wrap: anywhere; }
	li { padding-left: .25rem; margin-block: .55rem; }
	li::marker { font-weight: bold; color: var(--muted-foreground); }
	pre { white-space: pre-wrap; background: var(--muted); padding: .65rem; border-radius: .5rem; font-size: .8rem; margin-block: .5rem; }
	li a { text-decoration: underline; }
</style>
