<script lang="ts">
	import { resetMode, setMode, userPrefersMode } from 'mode-watcher';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { buttonVariants } from '$lib/components/ui/button/index.js';
	import SunIcon from '@lucide/svelte/icons/sun';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import MonitorIcon from '@lucide/svelte/icons/monitor';
	import CheckIcon from '@lucide/svelte/icons/check';
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class={buttonVariants({ variant: 'outline', size: 'icon-sm' })}
		aria-label="Toggle color theme"
	>
		<SunIcon
			class="size-4 scale-100 rotate-0 transition-all duration-250 dark:scale-0 dark:-rotate-90"
		/>
		<MoonIcon
			class="absolute size-4 scale-0 rotate-90 transition-all duration-250 dark:scale-100 dark:rotate-0"
		/>
		<span class="sr-only">Toggle theme</span>
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-36">
		<DropdownMenu.Item onclick={() => setMode('light')}>
			<SunIcon class="size-4" />
			<span>Light</span>
			{#if userPrefersMode.current === 'light'}
				<CheckIcon class="ml-auto size-3.5 text-muted-foreground" />
			{/if}
		</DropdownMenu.Item>
		<DropdownMenu.Item onclick={() => setMode('dark')}>
			<MoonIcon class="size-4" />
			<span>Dark</span>
			{#if userPrefersMode.current === 'dark'}
				<CheckIcon class="ml-auto size-3.5 text-muted-foreground" />
			{/if}
		</DropdownMenu.Item>
		<DropdownMenu.Item onclick={() => resetMode()}>
			<MonitorIcon class="size-4" />
			<span>System</span>
			{#if userPrefersMode.current === 'system'}
				<CheckIcon class="ml-auto size-3.5 text-muted-foreground" />
			{/if}
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
