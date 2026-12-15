<script lang="ts">
	import { useEngine } from '../../sim/context';
	import { limits, fixedSetting, valueError, type Setting } from '../../sim/firmwareParser';
	import { settingsInfo, hex } from '../../learning/editor';
	import { LIGHT_SLIDER_MAX, luxToSlider, sliderToLux } from '../../data/lightEnvironment';
	import { Button } from '../ui/button';

	let { settings, current, jump, change }: {
		settings: Setting[]; current: Setting;
		jump: (setting: Setting) => void; change: (raw: string) => void;
	} = $props();
	const board = useEngine();
	let name = $derived(current.name);
	let info = $derived(settingsInfo[name]);
	let light = $derived(name === 'LUX_DARK_THRESHOLD');
	let delay = $derived(name === 'POLL_INTERVAL_MS');
	let addresses = $derived(name === 'BH1750_ADDR' ? [0x23, 0x5c] : name === 'BME280_ADDR' ? [0x76, 0x77] : null);
	let valid = $derived(!valueError(name, current.raw));
	let value = $derived(Number(current.raw));
	let running = $derived(board.parsedConfig[info.key]);
	let active = $derived(!board.serialConnected && board.firmwareStatus === 'running' &&
		(delay || board.parsedConfig.mode !== 'scan') && !fixedSetting(board.parsedConfig.mode, name));
</script>

<div class="space-y-1.5 border-b bg-muted/25 px-3 py-2.5 text-xs">
	<div class="flex flex-wrap items-center gap-2">
		<select class="min-h-8 max-w-full rounded-lg border bg-background px-2 font-medium" aria-label="Program setting" value={name}
			onchange={e => jump(settings.find(s => s.name === e.currentTarget.value)!)}>
			{#each settings as s}
				<option value={s.name}>{settingsInfo[s.name].title}</option>
			{/each}
		</select>
		<Button variant="ghost" size="sm" onclick={() => jump(current)} title={'Select ' + name}>Line {current.line}</Button>
		{#if addresses}
			<select class="min-h-8 rounded-md border bg-background px-2 font-mono" aria-label={info.title} value={value}
				onchange={e => change(hex(Number(e.currentTarget.value)))}>
				{#if !addresses.includes(value)}<option value={value} disabled>{valid ? hex(value) : 'Choose'}</option>{/if}
				{#each addresses as address}<option value={address}>{hex(address)}</option>{/each}
			</select>
		{:else}
			<input type="range" aria-label={info.title} class="h-8 w-28 min-w-20 flex-1 accent-orange-600"
				min={limits[name][0]} max={light ? LIGHT_SLIDER_MAX : limits[name][1]} step={name === 'TEMP_WARN_C' ? 0.1 : 1}
				value={valid ? light ? luxToSlider(value) : value : 0}
				aria-valuetext={valid ? value + ' ' + info.unit : 'Invalid value'}
				oninput={e => change(String(light ? sliderToLux(e.currentTarget.valueAsNumber) : e.currentTarget.valueAsNumber))} />
			<span class="font-mono font-semibold">{valid ? value : '—'} {info.unit}</span>
		{/if}
		{#if delay && valid}<span>{+(1000 / value).toFixed(2)} checks/s</span>{/if}
		{#if active && valid && value !== running}
			<span class="font-medium text-orange-800 dark:text-orange-300">Board uses {addresses ? hex(running) : running} {info.unit}</span>
		{/if}
	</div>
	<p class="text-muted-foreground">{info.description}</p>
</div>
