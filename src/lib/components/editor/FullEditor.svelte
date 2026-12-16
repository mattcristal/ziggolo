<script lang="ts">
	import { tick } from 'svelte';
	import Play from '@lucide/svelte/icons/play';
	import Undo from '@lucide/svelte/icons/undo-2';
	import Redo from '@lucide/svelte/icons/redo-2';
	import Search from '@lucide/svelte/icons/search';
	import Sliders from '@lucide/svelte/icons/sliders-horizontal';
	import { explainLine, settingsInfo, templateGuides } from '../../learning/editor';
	import { useEngine } from '../../sim/context';
	import { FIRMWARE_EXAMPLES } from '../../sim/presets';
	import { fixedSetting, inspectFirmware, type Setting, type SourceRange, type SymbolName } from '../../sim/firmwareParser';
	import { challengeId, editorStorage } from '../../stores/editorDrafts.svelte';
	import { Button } from '../ui/button';
	import CopyButton from '../CopyButton.svelte';
	import SourceEditor from './SourceEditor.svelte';
	import ZigSyntax from '../learning/ZigSyntax.svelte';
	import { settingParts } from '../../learning/zigSyntax';
	import SettingsBar from './SettingsBar.svelte';
	import LiveBoard from './LiveBoard.svelte';
	import FollowCode from './FollowCode.svelte';
	import Output from './Output.svelte';

	let { lesson }: { lesson: boolean } = $props();
	const engine = useEngine();
	const files = engine.drafts;
	let source = $state<SourceEditor>();
	let mobile = $state<HTMLDivElement>();
	let pane = $state('Code');
	let options = $state(false);
	let controls = $state(true);
	let canUndo = $state(false);
	let canRedo = $state(false);
	let cursorLine = $state(1);
	let selected = $state<SymbolName>('LUX_DARK_THRESHOLD');
	let checked = $derived(inspectFirmware(engine.code, files.example.id));
	let issue = $derived(checked.error);
	let example = $derived(checked.example ?? files.example);
	let settings = $derived(checked.settings.filter(s => !fixedSetting(example.mode, s.name)));
	let current = $derived(settings.find(s => s.name === selected) ?? settings[0]);
	let cursorSetting = $derived(settings.find(s => s.line === cursorLine));
	let originalLine = $derived(cursorSetting && example.code.split('\n').find(line =>
		line.startsWith('pub const ' + cursorSetting?.name + ':')));
	let threshold = $derived(settings.find(s => s.name === 'LUX_DARK_THRESHOLD'));
	let dirty = $derived(engine.hasUnflashedChanges);
	let disabled = $derived(engine.serialConnected || !!issue);
	let fontSize = $state(14);
	try {
		const saved = Number(editorStorage()?.getItem('ziggolo:editor:font'));
		if (saved >= 12 && saved <= 22) fontSize = saved;
	} catch { /* Defaults work with storage blocked. */ }
	$effect(() => {
		try { editorStorage()?.setItem('ziggolo:editor:font', String(fontSize)); } catch { /* Memory only. */ }
	});
	$effect(() => {
		if (engine.serialConnected && pane === 'Board') pane = 'Code';
	});

	async function run() {
		if (disabled) return;
		engine.flashAndRun();
		if (!lesson && mobile?.offsetWidth) {
			pane = 'Board';
			await tick();
			mobile.scrollIntoView({ block: 'start' });
			mobile.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({ preventScroll: true });
		}
	}
	async function jump(range: SourceRange) {
		pane = 'Code';
		await tick();
		source?.select(range);
	}
	function selectSetting(setting: Setting) {
		selected = setting.name;
		void jump(setting);
	}
	function selectLine(line: number) {
		cursorLine = line;
		if (cursorSetting) selected = cursorSetting.name;
	}
	function changeSetting(raw: string) {
		if (current) source?.change(current.from, current.to, raw);
	}
	function restore(code: string) {
		source?.change(0, engine.code.length, code);
		void jump({ from: 0, to: 0, line: 1 });
	}
	function repair() {
		if (issue?.fix === undefined) return;
		const { from, to, fix, line } = issue;
		source?.change(from, to, fix);
		void jump({ from, to: from + fix.length, line });
	}
	async function editCommand(command: 'undo' | 'redo' | 'search') {
		pane = 'Code';
		await tick();
		source?.command(command);
	}
	function open(id: string) {
		cursorLine = 1;
		pane = 'Code';
		files.open(id);
		selected = 'LUX_DARK_THRESHOLD';
	}
</script>

<div class="workspace min-w-0">
	<div class="flex flex-wrap items-center gap-1.5 border-b px-3 py-2">
		{#if lesson}
			<Button variant="outline" size="sm" disabled={!threshold} onclick={() => threshold && selectSetting(threshold)}>Select threshold value</Button>
			<Button variant="ghost" size="sm" onclick={() => restore(files.example.code)}>Restore example</Button>
		{:else}
			<select class="min-h-9 w-48 max-w-full min-w-0 flex-auto rounded-md border bg-background px-2 text-sm font-medium sm:max-w-60"
				aria-label="Example program" value={files.id} onchange={event => open(event.currentTarget.value)}>
				{#each FIRMWARE_EXAMPLES as item}<option value={item.id}>{item.name}</option>{/each}
				{#if files.hasCopy}<option value={challengeId}>Guided copy</option>{/if}
			</select>
		{/if}
		<div class="flex items-center">
			<Button size="icon" variant="ghost" aria-label="Undo" title="Undo" disabled={!canUndo} onclick={() => editCommand('undo')}><Undo /></Button>
			<Button size="icon" variant="ghost" aria-label="Redo" title="Redo" disabled={!canRedo} onclick={() => editCommand('redo')}><Redo /></Button>
			<Button size="icon" variant="ghost" aria-label="Find and replace" title="Find and replace"
				onclick={() => editCommand('search')}><Search /></Button>
			<Button size="icon" variant="ghost" aria-label="Editor options" title="Editor options" aria-expanded={options} onclick={() => options = !options}><Sliders /></Button>
		</div>
		{#if !engine.serialConnected}
			<FollowCode source={engine.code} cycle={engine.latestCycle} {fontSize} />
		{/if}
		<Button class="ml-auto max-sm:h-8 max-sm:px-2 max-sm:text-xs bg-orange-400 font-semibold text-slate-950 hover:bg-orange-300" size="lg" {disabled}
			onclick={run} title="Apply to the virtual board (Ctrl or Cmd + Enter)"><Play class="fill-current" />Flash &amp; Run</Button>
	</div>
	{#if !lesson}
		{@const guide = templateGuides[example.mode]}
		<div class="border-b bg-muted/20 px-3 py-2 text-sm leading-relaxed">
			<p><strong>{guide.title}</strong> · {guide.intro}</p>
			{#if !engine.serialConnected}<p class="text-muted-foreground">{guide.tryIt}</p>{/if}
		</div>
	{/if}
	{#if options}
		<div class="space-y-2 border-b bg-muted/30 p-3 text-xs">
			<div class="flex flex-wrap items-center gap-3">
				<label>Font size
					<select class="rounded border bg-background p-1" bind:value={fontSize}>
						{#each [12,13,14,15,16,18,20,22] as n}<option value={n}>{n} px</option>{/each}
					</select>
				</label>
				{#if !lesson}
					<label class="flex items-center gap-2"><input type="checkbox" bind:checked={controls} />Show setting controls</label>
					<Button size="sm" variant="outline" onclick={() => restore(files.example.code)}>Restore example</Button>
				{/if}
				<CopyButton label="Copy Zig" text={() => engine.code} />
				{#if dirty && engine.activeExampleId === files.example.id}
					<Button size="sm" variant="outline" onclick={() => restore(engine.flashedCode)}>Revert to flashed code</Button>
				{/if}
			</div>
			<p><code>{example.filename}</code> · {example.description}</p>
			{#if example.mode === 'comfort'}<p>The comfort score uses fixed rules. Choose Sensor Telemetry to edit the light and temperature limits.</p>{/if}
			<p>Tab indents. Shift + Tab unindents. Press Escape then Tab to leave. Ctrl or Cmd with Enter or S runs the draft.</p>
			<p>The simulator reads settings from four examples. To run custom Zig on hardware, edit and build the project in <code>firmware/</code>, load the UF2 file and connect your board.</p>
		</div>
	{/if}
	{#if engine.serialConnected}
		<p class="border-b p-3 text-sm">Real board connected. Edit and copy drafts here. Disconnect to run on the virtual board.</p>
	{/if}
	{#if !lesson}
		<div bind:this={mobile} class="mobile flex scroll-mt-28 gap-1 border-b p-1" role="group" aria-label="Editor views">
			{#each engine.serialConnected ? ['Code', 'Output'] : ['Code', 'Board', 'Output'] as name}
				<Button class="flex-1" variant={pane === name ? 'secondary' : 'ghost'} aria-pressed={pane === name} onclick={() => pane = name}>{name}</Button>
			{/each}
		</div>
	{/if}
	{#if issue}
		<div role="alert" class="flex flex-wrap items-center gap-2 border-b bg-destructive/5 px-3 py-2 text-sm">
			<Button variant="link" size="sm" class="text-destructive" onclick={() => issue && jump(issue)}>Line {issue.line}</Button>
			<p class="min-w-44 flex-1">{issue.message} The running program is unchanged.</p>
			{#if issue.action}<Button variant="outline" size="sm" onclick={repair}>{issue.action}</Button>{/if}
		</div>
	{/if}
	<div class:split={!lesson && !engine.serialConnected}>
		<div class="flex min-w-0 flex-col" class:inactive={pane !== 'Code'}>
			{#if !lesson && controls && current}
				<div class="settings"><SettingsBar {settings} {current} jump={selectSetting} change={changeSetting} /></div>
			{/if}
			<div class="editor-surface">
				{#key files.id}
					<SourceEditor bind:this={source} value={engine.code} initial={issue ?? current} {settings} {issue} {fontSize}
						onedit={code => engine.code = code} online={selectLine} onrun={run}
						onhistory={(undo, redo) => { canUndo = undo; canRedo = redo; }} />
				{/key}
			</div>
			<div class="flex flex-wrap items-center gap-x-3 gap-y-1 border-t px-3 py-2 text-xs text-muted-foreground">
				<details class="w-full">
					<summary class="w-fit cursor-pointer font-medium text-foreground">Explain line {cursorLine}</summary>
					<div class="mt-2 space-y-2 text-sm leading-relaxed">
						{#if cursorSetting && originalLine}
							<p>{settingsInfo[cursorSetting.name].description}</p>
							<p>Original example</p>
							<code class="block break-all text-xs text-foreground">{originalLine}</code>
						{:else if issue?.line === cursorLine}
							<p>{issue.message}</p><code class="block break-all text-xs">{issue.detail}</code>
						{:else}
							<p>{explainLine(engine.code.split('\n')[cursorLine - 1] ?? '', example.mode)}</p>
						{/if}
					</div>
				</details>
				{#if cursorSetting && issue?.line !== cursorLine}
					<ZigSyntax parts={settingParts(cursorSetting.name, cursorSetting.raw)} />
				{/if}
				<span class="font-mono">{example.filename.split('/').at(-1)}</span>
				{#if dirty}<span class="font-medium text-orange-800 dark:text-orange-300">Unflashed changes</span>{/if}
				{#if !lesson}<span class="ml-auto">{files.persistent ? 'Saved locally' : 'Tab only'}</span>{/if}
			</div>
		</div>
		{#if !lesson && !engine.serialConnected}
			<div class:inactive={pane !== 'Board'} class="min-w-0 border-l bg-muted/20">
				<LiveBoard selected={controls ? current?.name : undefined} />
			</div>
		{/if}
	</div>
	{#if !lesson}
		<div class:inactive={pane !== 'Output'}>
			<Output {issue} locate={() => issue && jump(issue)} />
		</div>
	{/if}
</div>

<style>
	.workspace { container-type: inline-size; }
	.editor-surface { height: clamp(20rem, 49dvh, 38rem); }
	@container (min-width: 800px) {
		.mobile { display: none; }
		.split { display: grid; grid-template-columns: minmax(0, 1fr) clamp(17rem, 28%, 21rem); }
	}
	@container (max-width: 550px) {
		.settings { order: 1; border-top: 1px solid var(--border); }
		.editor-surface { height: clamp(14rem, 38dvh, 23rem); }
	}
	@container (max-width: 799px) {
		.inactive { display: none; }
	}
</style>
