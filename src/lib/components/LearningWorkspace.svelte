<script lang="ts">
	import { tick } from 'svelte';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CheckIcon from '@lucide/svelte/icons/check';
	import ClockIcon from '@lucide/svelte/icons/clock';
	import LightbulbIcon from '@lucide/svelte/icons/lightbulb';
	import { FIRST_LESSON, type OnboardingStepMeta } from '$lib/data/onboardingSteps';
	import { engine } from '$lib/sim/engine.svelte';
	import { onboarding } from '$lib/stores/onboarding.svelte';
	import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
	import HardwareWorkbench from './HardwareWorkbench.svelte';
	import QuickEnvironmentBar from './QuickEnvironmentBar.svelte';
	import LightExperiment from './LightExperiment.svelte';
	import SensorConnectedDialog from './SensorConnectedDialog.svelte';

	let { onRestart }: { onRestart: () => void } = $props();

	let hintOpen = $state(false);
	let review = $state<OnboardingStepMeta | null>(null);
	let heading = $state<HTMLHeadingElement>();
	let activityHeading = $state<HTMLHeadingElement>();
	let continueButton = $state<HTMLButtonElement | null>(null);
	let meta = $derived(onboarding.currentMeta);
	let ready = $derived(onboarding.canContinue(engine));
	let requiredSensor = $derived(meta.id === 'connect_bh1750' || meta.id === 'try_light' ? 'light'
		: meta.id === 'connect_bme280' || meta.id === 'explore' ? 'weather' : null);
	let actionLabel = $derived(meta.id === 'power_usb' ? 'Turn on the board'
		: meta.id === 'connect_bh1750' ? 'Connect the light sensor'
		: meta.id === 'connect_bme280' ? 'Connect the weather sensor'
		: !engine.usbConnected ? 'Turn on the board'
		: !engine.cable1Connected ? 'Connect the light sensor'
		: requiredSensor === 'weather' && !engine.cable2Connected ? 'Connect the weather sensor'
		: !engine.running && engine.firmwareStatus !== 'flashing' ? 'Run the program'
		: null);

	async function connectHardware() {
		const runProgram = actionLabel === 'Run the program';
		if (!engine.usbConnected) engine.powerOn();
		if (requiredSensor && !engine.cable1Connected) engine.toggleCable1();
		if (requiredSensor === 'weather' && !engine.cable2Connected) engine.toggleCable2();
		if (runProgram) engine.toggleRunPause();
		await tick();
		if (ready) continueButton?.focus({ preventScroll: true });
		else activityHeading?.focus({ preventScroll: true });
	}

	async function changeStep(action: () => void) {
		action();
		review = null;
		hintOpen = false;
		await tick();
		heading?.focus();
	}
</script>

<section class="mx-auto w-full max-w-[1270px] px-4 pt-6 pb-12 sm:px-7 sm:pt-9 lg:px-9" aria-labelledby="lesson-title">
	<div class="grid gap-6 lg:grid-cols-[195px_minmax(0,1fr)] lg:gap-10">
		<nav aria-label="Lesson progress" class="min-w-0 border-b border-border pb-4 lg:border-b-0 lg:pt-2">
			<p class="text-sm font-semibold">Lesson progress</p>
			<ol class="mt-3 grid grid-cols-5 gap-1.5 lg:flex lg:flex-col lg:gap-1" role="list">
				{#each FIRST_LESSON.steps as step, index (step.id)}
					{@const done = onboarding.completed || index < onboarding.stepIndex}
					{@const current = !onboarding.completed && index === onboarding.stepIndex}
					<li class="min-w-0" aria-current={current ? 'step' : undefined}>
						{#snippet item()}
							<span class="flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold {current ? 'bg-amber-500 text-zinc-950' : done ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300' : 'bg-muted text-muted-foreground'}">
								{#if done}<CheckIcon class="size-3.5" aria-hidden="true" /><span class="sr-only">Completed</span>{:else}{index + 1}{/if}
							</span>
							<span class="sr-only lg:not-sr-only">{step.shortLabel}</span>
						{/snippet}
						{#if done}
							<button type="button" class="flex min-h-11 w-full items-center gap-2 rounded-lg px-1.5 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring" aria-expanded={review?.id === step.id} aria-controls={review?.id === step.id ? 'lesson-review' : undefined} onclick={() => (review = review?.id === step.id ? null : step)}>
								{@render item()}
							</button>
						{:else}
							<div class="flex min-h-11 items-center gap-2 px-1.5 text-sm {current ? 'font-semibold' : 'text-muted-foreground'}">
								{@render item()}
							</div>
						{/if}
					</li>
				{/each}
			</ol>
			<div class="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 lg:mt-3 lg:block lg:px-1.5">
				<p class="text-sm text-muted-foreground" aria-live="polite">
					{onboarding.completed ? 'Lesson complete' : `Step ${onboarding.stepIndex + 1} of ${FIRST_LESSON.steps.length}`}
				</p>
				{#if !engine.serialConnected}
					<details class="text-sm text-muted-foreground lg:mt-5">
						<summary class="w-fit cursor-pointer rounded-sm py-1 font-medium hover:text-foreground">Lesson settings</summary>
						<Button variant="ghost" class="mt-1 min-h-10 px-2" onclick={() => changeStep(onRestart)}>Restart lesson</Button>
					</details>
				{/if}
			</div>
		</nav>

		<div class="min-w-0">
			<header class="pb-5 sm:pb-6">
				<p class="mb-2 flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
					<ClockIcon class="size-4" aria-hidden="true" />
					{FIRST_LESSON.duration}
				</p>
				<h1 id="lesson-title" data-view-heading tabindex="-1" class="text-3xl leading-tight font-bold tracking-[-0.045em] outline-none sm:text-4xl">{FIRST_LESSON.title}</h1>
				<p class="mt-2 max-w-[65ch] leading-relaxed text-muted-foreground">{FIRST_LESSON.objective}</p>
			</header>

			{#if review}
				<aside id="lesson-review" aria-label="Review {review.shortLabel}" class="mb-5 rounded-xl bg-muted/50 px-4 py-4 sm:px-5">
					<h2 class="font-semibold">{review.title}</h2>
					<p class="mt-1 max-w-[65ch] text-sm leading-relaxed text-muted-foreground">{review.feedback ?? review.instruction}</p>
				</aside>
			{/if}

			{#if onboarding.completed}
				<div class="rounded-xl bg-muted/45 p-5 sm:p-8">
					<CheckIcon class="mb-3 size-6 text-amber-700 dark:text-amber-300" aria-hidden="true" />
					<h2 bind:this={heading} tabindex="-1" class="text-2xl font-semibold tracking-tight outline-none">Your first lesson is complete</h2>
					<p class="mt-2 max-w-[60ch] leading-relaxed text-muted-foreground">You powered a board and connected two sensors. A program can use their readings to respond to changes in the room.</p>
					<Button href="#environment" class="ziggolo-primary mt-5 min-h-11 px-4">Explore the environment <ArrowRightIcon aria-hidden="true" /></Button>
				</div>
			{:else if engine.serialConnected}
				<div class="rounded-xl bg-muted/45 p-5 sm:p-8">
					<h2 class="text-xl font-semibold tracking-tight">Your real board is connected</h2>
					<p class="mt-2 max-w-[60ch] leading-relaxed text-muted-foreground">This lesson uses the virtual board. Disconnect your real board to resume the activity.</p>
					<Button class="ziggolo-primary mt-5 min-h-11 px-4" disabled={engine.serialDisconnecting} onclick={() => engine.disconnectSerial()}>
						{engine.serialDisconnecting ? 'Disconnecting…' : 'Disconnect and resume'}
					</Button>
				</div>
			{:else}
				<div class="border-t border-border pt-5">
					<h2 id="guided-setup-title" bind:this={heading} tabindex="-1" class="text-xl font-semibold tracking-tight outline-none sm:text-2xl">{meta.title}</h2>
					<p class="mt-2 mb-4 max-w-[68ch] leading-relaxed text-muted-foreground">{meta.instruction}</p>
					<HardwareWorkbench variant="learn" guidedStep={meta.id} />

					<div class="mt-4 sm:mt-5">
						<h3 bind:this={activityHeading} tabindex="-1" class="sr-only">Activity</h3>
						{#if meta.id === 'try_light'}
							<LightExperiment />
						{:else if meta.id === 'explore' && ready}
							<QuickEnvironmentBar idPrefix="lesson" guided />
						{/if}

						{#if ready && meta.feedback}
							<p role="status" class="mt-4 flex max-w-[70ch] items-start gap-2 text-sm leading-relaxed text-emerald-800 dark:text-emerald-300">
								<CheckIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
								{meta.feedback}
							</p>
						{/if}
						<div class="mt-4 flex flex-wrap items-center gap-2">
							{#if actionLabel && !ready}
								<Button class="ziggolo-primary min-h-11 whitespace-normal px-4" onclick={connectHardware}>{actionLabel}</Button>
							{/if}
							<Button
								bind:ref={continueButton}
								variant={actionLabel && !ready ? 'outline' : 'default'}
								class="min-h-11 px-4 {ready ? 'ziggolo-primary' : ''}"
								disabled={!ready}
								onclick={() => changeStep(() => onboarding.advance(engine))}
							>
								{meta.id === 'explore' ? 'Finish lesson' : 'Continue'} <ArrowRightIcon aria-hidden="true" />
							</Button>
							<Button variant="ghost" class="min-h-11 px-3 text-muted-foreground" aria-expanded={hintOpen} aria-controls="lesson-hint" onclick={() => (hintOpen = !hintOpen)}>
								<LightbulbIcon aria-hidden="true" /> Hint
							</Button>
							{#if ready && (meta.id === 'connect_bh1750' || meta.id === 'connect_bme280')}
								<Button variant="ghost" class="min-h-11 px-3 text-muted-foreground" aria-haspopup="dialog" onclick={() => (onboarding.activePopup = meta.id === 'connect_bh1750' ? 'bh1750' : 'bme280')}>See a live reading</Button>
							{/if}
						</div>
						<div id="lesson-hint" hidden={!hintOpen} class="mt-3 max-w-[65ch] rounded-lg bg-amber-500/10 px-4 py-3 text-sm leading-relaxed">
							{meta.hint}
						</div>

						{#key meta.id}
							{#if meta.technicalDetail}
								<details class="mt-3 max-w-[65ch] text-sm text-muted-foreground">
									<summary class="w-fit cursor-pointer rounded-sm py-1 font-medium hover:text-foreground">Technical details</summary>
									<p class="mt-2 leading-relaxed">{meta.technicalDetail}</p>
									{#if meta.id === 'try_light'}
										<a href="#code" class={buttonVariants({ variant: 'link', class: 'mt-1 px-0' })}>Open Code Editor</a>
										<Button variant="ghost" class="mt-1" onclick={() => changeStep(() => onboarding.skipLightExperiment())}>Skip experiment</Button>
									{/if}
								</details>
							{/if}
						{/key}
					</div>
				</div>
				<SensorConnectedDialog />
			{/if}
		</div>
	</div>
</section>
