<script lang="ts">
	import { practiceBoard } from '$lib/learning/hardware';
	import { tick } from 'svelte';
	import Route from '@lucide/svelte/icons/route';
	import { Button } from '../ui/button';
	import { followCode, type Walkthrough } from '../../learning/followCode';
	import type { CycleRecording } from '../../sim/virtualBus';

	let { source, cycle, fontSize = 14, demo = false }: { source?: string; cycle?: CycleRecording | null; fontSize?: number; demo?: boolean } = $props();
	let recording = $state.raw<Walkthrough | string>();
	let dialog: HTMLDialogElement;

	async function open() {
		if (demo) {
			const board = practiceBoard();
			try {
				board.env.lux = 25;
				board.sampleEnvironment();
				recording = followCode(board.flashedCode, board.latestCycle);
			} finally {
				board.destroy();
			}
		} else recording = followCode(source ?? '', cycle ?? null);
		await tick();
		dialog.showModal();
	}
</script>

<Button size="sm" variant="outline" onclick={open} aria-haspopup="dialog"><Route />{demo ? 'Trace a program' : 'Follow your code'}</Button>
<dialog bind:this={dialog} aria-label="Follow your code" onclose={() => recording = undefined}
	class="fixed m-auto w-[min(96vw,72rem)] max-w-none rounded-xl border bg-background text-foreground shadow-xl backdrop:bg-slate-950/65">
	{#if typeof recording === 'string'}
		<div class="space-y-4 p-5">
			<h2 class="text-lg font-semibold">Follow your code</h2>
			<p>{recording}</p>
			<Button onclick={() => dialog.close()}>Back to editor</Button>
		</div>
	{:else if recording}
		{#await import('./CodeReplay.svelte')}
			<p role="status" class="p-5">Loading recording…</p>
		{:then { default: CodeReplay }}
			<CodeReplay {recording} {fontSize} exit={() => dialog.close()} />
		{:catch}
			<p role="alert" class="p-4">Couldn’t load the replay. Try again after reloading.</p>
			<Button onclick={() => dialog.close()}>Exit</Button>
		{/await}
	{/if}
</dialog>
