<script lang="ts">
	import { useEngine } from '../../sim/context';
	import { hex } from '../../learning/editor';
	import type { FirmwareIssue } from '../../sim/firmwareParser';
	import { Button } from '../ui/button';
	import * as Tabs from '../ui/tabs';
	import ChevronUp from '@lucide/svelte/icons/chevron-up';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	let { issue, locate }: { issue?: FirmwareIssue; locate: () => void } = $props();
	const board = useEngine();
	let tab = $state('serial');
	let open = $state(true);
	$effect(() => {
		if (board.serialConnected && tab === 'bus') tab = 'serial';
	});
</script>

<Tabs.Root bind:value={tab} class="min-w-0 gap-0 border-t">
	<div class="flex flex-wrap items-center justify-between gap-1 px-2 py-1">
		<Tabs.List variant="line" class="h-9 max-w-full">
			<Tabs.Trigger value="serial" onclick={() => open = true}>Serial</Tabs.Trigger>
			<Tabs.Trigger value="problems" onclick={() => open = true}>Problems {issue ? '(1)' : ''}</Tabs.Trigger>
			{#if !board.serialConnected}
				<Tabs.Trigger value="bus" onclick={() => open = true}>I2C</Tabs.Trigger>
			{/if}
		</Tabs.List>
		<Button size="icon-sm" variant="ghost" aria-label={open ? 'Collapse output' : 'Expand output'}
			aria-expanded={open} onclick={() => open = !open}>
			{#if open}<ChevronDown />{:else}<ChevronUp />{/if}
		</Button>
	</div>
	{#if open}
		<Tabs.Content value="serial" class="min-w-0">
			<!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard scrolling for the message history) -->
			<div class="log" tabindex="0" role="region" aria-label="Latest serial messages">
				{#each board.serialLines.slice(-10).reverse() as line (line.id)}
					<p class:text-destructive={line.level === 'error'}><span class="text-muted-foreground">{line.timestamp}</span> {line.text}</p>
				{:else}Waiting for serial messages…{/each}
			</div>
			<Button href="/playground/console" size="sm" variant="link">Open Serial Console</Button>
		</Tabs.Content>
		<Tabs.Content value="problems" class="space-y-2 bg-muted/40 p-3 text-sm">
			{#if issue}
				<Button variant="link" size="sm" onclick={locate}>Go to line {issue.line}</Button>
				<p>{issue.message}</p><code class="break-all text-xs">{issue.detail}</code>
			{:else}
				<p>The simulator recognizes this example and its settings.</p>
			{/if}
		</Tabs.Content>
		<Tabs.Content value="bus" class="min-w-0">
			<!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard scrolling for the message history) -->
			<div class="log" tabindex="0" role="region" aria-label="Latest I2C messages">
				{#each board.i2cLog.slice(0,12) as tx (tx.id)}
					<p>{tx.timestampMs} ms · {hex(tx.address)} · {tx.note} · {tx.ack ? 'Reply' : 'No reply'}</p>
				{:else}Waiting for sensor messages…{/each}
			</div>
			<Button href="/playground/console/i2c" size="sm" variant="link">Open I2C Monitor</Button>
		</Tabs.Content>
	{/if}
</Tabs.Root>

<style>
	.log { height: 7rem; overflow: auto; overflow-anchor: none; background: var(--muted); padding: .6rem 1rem; font: 12px/1.8 var(--font-mono); }
	.log p { white-space: pre; }
	@container (max-width: 799px) {
		.log { height: 45dvh; }
		.log p { white-space: pre-wrap; overflow-wrap: anywhere; }
	}
</style>
