<script lang="ts">
	import { useEngine } from '$lib/sim/context';
	import type { OnboardingStepId } from '$lib/data/onboardingSteps';

	const engine = useEngine();
	let { guidedStep, showHotspots }: { guidedStep?: OnboardingStepId; showHotspots: boolean } = $props();
</script>

<!-- Guided Walkthrough Spotlight Callouts -->
{#if guidedStep}
	<g class="pointer-events-none">
		{#if guidedStep === 'power_usb' && !engine.usbConnected}
			<rect
				x="-84"
				y="112"
				width="112"
				height="118"
				rx="10"
				class="guided-spotlight amber"
			/>
			<text x="-28" y="102" text-anchor="middle" class="hotspot-tag doc">
				USB CABLE
			</text>
		{:else if guidedStep === 'connect_bh1750' && !engine.cable1Connected}
			<rect
				x="368"
				y="104"
				width="102"
				height="118"
				rx="10"
				class="guided-spotlight sky"
			/>
			<text x="419" y="95" text-anchor="middle" class="hotspot-tag action">
				LIGHT SENSOR CABLE
			</text>
		{:else if guidedStep === 'try_light'}
			<rect
				x="104"
				y="108"
				width="36"
				height="46"
				rx="8"
				class="guided-spotlight amber"
			/>
			<text x="122" y="102" text-anchor="middle" class="hotspot-tag doc">
				BOARD LIGHT
			</text>
			<rect
				x="498"
				y="96"
				width="80"
				height="82"
				rx="10"
				class="guided-spotlight amber"
			/>
			<text x="538" y="88" text-anchor="middle" class="hotspot-tag doc">
				LIGHT SENSOR
			</text>
		{:else if guidedStep === 'connect_bme280' && !engine.cable2Connected}
			<rect
				x="608"
				y="104"
				width="88"
				height="118"
				rx="10"
				class="guided-spotlight emerald"
			/>
			<text x="652" y="95" text-anchor="middle" class="hotspot-tag emerald">
				WEATHER SENSOR CABLE
			</text>
		{/if}
	</g>
{/if}

<!-- Optional Discoverability Hotspot Callout Overlay -->
{#if showHotspots}
	<g class="pointer-events-none hotspot-overlay">
		<!-- Interactive actions (sky dashed) -->
		<rect x="-82" y="116" width="102" height="66" rx="8" class="hotspot-action-box" />
		<text x="-31" y="109" text-anchor="middle" class="hotspot-tag action">USB POWER</text>

		<rect x="372" y="102" width="90" height="58" rx="8" class="hotspot-action-box" />
		<text x="417" y="96" text-anchor="middle" class="hotspot-tag action">CLICK CABLE</text>

		<rect x="612" y="102" width="76" height="58" rx="8" class="hotspot-action-box" />
		<text x="650" y="96" text-anchor="middle" class="hotspot-tag action">CLICK CABLE</text>

		<rect x="52" y="166" width="102" height="56" rx="8" class="hotspot-action-box" />
		<text x="103" y="234" text-anchor="middle" class="hotspot-tag action">BOOTSEL / RESET</text>

		<rect x="492" y="196" width="90" height="32" rx="7" class="hotspot-action-box" />
		<text x="537" y="241" text-anchor="middle" class="hotspot-tag action">ADDR JUMPER</text>

		<rect x="716" y="196" width="92" height="32" rx="7" class="hotspot-action-box" />
		<text x="762" y="241" text-anchor="middle" class="hotspot-tag action">SDO JUMPER</text>

		<!-- Docs hotspots (amber dashed) -->
		<rect x="164" y="102" width="78" height="78" rx="8" class="hotspot-doc-box" />
		<text x="203" y="96" text-anchor="middle" class="hotspot-tag doc">RP2350 DOCS</text>

		<rect x="506" y="104" width="64" height="56" rx="8" class="hotspot-doc-box" />
		<text x="538" y="96" text-anchor="middle" class="hotspot-tag doc">BH1750 DOCS</text>

		<rect x="730" y="104" width="64" height="56" rx="8" class="hotspot-doc-box" />
		<text x="762" y="96" text-anchor="middle" class="hotspot-tag doc">BME280 DOCS</text>
	</g>
{/if}

<style>
	.hotspot-action-box {
		fill: rgba(56, 189, 248, 0.08);
		stroke: #38bdf8;
		stroke-width: 1.4;
		stroke-dasharray: 4 3;
		animation: hotspot-pulse 2s ease-in-out infinite;
	}

	.hotspot-doc-box {
		fill: rgba(245, 158, 11, 0.08);
		stroke: #f59e0b;
		stroke-width: 1.4;
		stroke-dasharray: 4 3;
		animation: hotspot-pulse 2s ease-in-out infinite;
	}

	.hotspot-tag {
		font-family: var(--font-mono);
		font-size: 8px;
		font-weight: 700;
		letter-spacing: 0.06em;
	}

	.hotspot-tag.action {
		fill: #0284c7;
	}

	.hotspot-tag.doc {
		fill: #d97706;
	}

	.hotspot-tag.emerald {
		fill: #059669;
	}

	:global(.dark) .hotspot-tag.action {
		fill: #7dd3fc;
	}

	:global(.dark) .hotspot-tag.doc {
		fill: #fcd34d;
	}

	:global(.dark) .hotspot-tag.emerald {
		fill: #6ee7b7;
	}

	.guided-spotlight {
		stroke-width: 2;
		stroke-dasharray: 6 4;
		animation: hotspot-pulse 1.5s ease-in-out infinite;
	}

	.guided-spotlight.amber {
		fill: rgba(245, 158, 11, 0.08);
		stroke: #f59e0b;
	}

	.guided-spotlight.sky {
		fill: rgba(56, 189, 248, 0.08);
		stroke: #38bdf8;
	}

	.guided-spotlight.emerald {
		fill: rgba(16, 185, 129, 0.08);
		stroke: #10b981;
	}

	@keyframes hotspot-pulse {
		0%,
		100% {
			opacity: 0.95;
		}
		50% {
			opacity: 0.5;
		}
	}
</style>
