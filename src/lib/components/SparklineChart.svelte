<script lang="ts">
	import { untrack } from 'svelte';
	import { crossedThreshold } from './threshold';
	export interface SparklineThreshold {
		value: number;
		label: string;
		color: string;
	}

	interface Props {
		values: (number | null)[];
		timestamps?: number[];
		color: string;
		unit: string;
		height?: number;
		minSpan?: number;
		minBound?: number;
		maxBound?: number;
		decimals?: number;
		threshold?: SparklineThreshold;
	}

	let {
		values,
		timestamps,
		color,
		unit,
		height = 76,
		minSpan = 0,
		minBound,
		maxBound,
		decimals = 1,
		threshold,
	}: Props = $props();

	let containerWidth = $state(320);
	let selectedTime = $state<number | null>(null);
	let start = $derived(timestamps?.[0]);
	let end = $derived(timestamps?.at(-1));

	function clock(time: number) {
		return new Date(time).toTimeString().slice(0, 8);
	}

	let hoverIdx = $state<number | null>(null);
	let keyboardIndex = $state<number | null>(null);
	let width = $derived(Math.max(120, Math.round(containerWidth)));
	const padX = 6;
	const padY = 8;

	let valid = $derived(values.filter((v): v is number => v !== null && Number.isFinite(v)));

	let stats = $derived.by(() => {
		if (valid.length === 0) {
			return { min: 0, max: 1, lo: 0, hi: 1 };
		}
		const rawMin = Math.min(...valid);
		const rawMax = Math.max(...valid);
		// Include threshold lightly when reasonably close so users can see approaching alert lines
		let spanMin = rawMin;
		let spanMax = rawMax;
		if (threshold && Number.isFinite(threshold.value)) {
			const range = Math.max(2, rawMax - rawMin);
			if (Math.abs(threshold.value - rawMax) <= range * 2.5 && Math.abs(threshold.value - rawMin) <= range * 2.5) {
				spanMin = Math.min(spanMin, threshold.value);
				spanMax = Math.max(spanMax, threshold.value);
			}
		}
		// Leave room for normal sensor noise so a steady signal looks steady.
		const padding = Math.max(0, minSpan - (spanMax - spanMin)) / 2;
		spanMin -= padding;
		spanMax += padding;
		const span = Math.max(0.5, spanMax - spanMin);
		const lo = minBound !== undefined ? Math.min(minBound, spanMin) : spanMin - span * 0.15;
		const hi = maxBound !== undefined ? Math.max(maxBound, spanMax) : spanMax + span * 0.15;
		return { min: rawMin, max: rawMax, lo, hi: hi === lo ? lo + 1 : hi };
	});

	interface Point {
		idx: number;
		x: number;
		y: number;
		v: number;
	}

	// Group contiguous non-null samples into segments so sensor outages render as gaps
	let segments = $derived.by<Point[][]>(() => {
		const n = values.length;
		if (n === 0) return [];
		const usableW = width - padX * 2;
		const usableH = height - padY * 2;
		const duration = start != null && end != null ? end - start : 0;

		const result: Point[][] = [];
		let current: Point[] = [];

		for (let i = 0; i < n; i++) {
			const v = values[i];
			if (v === null || !Number.isFinite(v)) {
				if (current.length > 0) {
					result.push(current);
					current = [];
				}
				continue;
			}
			const time = timestamps?.[i];
			const fraction = duration > 0 && time != null && start != null
				? (time - start) / duration : i / Math.max(1, n - 1);
			const x = padX + fraction * usableW;
			const norm = (v - stats.lo) / (stats.hi - stats.lo);
			const y = padY + (1 - Math.max(0, Math.min(1, norm))) * usableH;
			current.push({ idx: i, x, y, v });
		}
		if (current.length > 0) result.push(current);
		return result;
	});

	let allPoints = $derived(segments.flat());

	let thresholdY = $derived.by<number | null>(() => {
		if (!threshold || valid.length === 0) return null;
		if (threshold.value < stats.lo || threshold.value > stats.hi) return null;
		const usableH = height - padY * 2;
		const norm = (threshold.value - stats.lo) / (stats.hi - stats.lo);
		return padY + (1 - Math.max(0, Math.min(1, norm))) * usableH;
	});

	let hoveredPoint = $derived.by<Point | null>(() => {
		if (keyboardIndex !== null) return allPoints[Math.min(keyboardIndex, allPoints.length - 1)] ?? null;
		if (selectedTime !== null) return allPoints.find(p => timestamps?.[p.idx] === selectedTime) ?? null;
		if (hoverIdx === null) return null;
		return allPoints.find((p) => p.idx === hoverIdx) ?? null;
	});

	let hoveredTimeLabel = $derived.by<string | null>(() => {
		if (!hoveredPoint || !timestamps) return null;
		const ts = timestamps[hoveredPoint.idx];
		return ts == null ? null : clock(ts);
	});

	let linePath = $derived(
		segments
			.map((seg) =>
				seg
					.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
					.join(' ')
			)
			.join(' ')
	);

	let areaPaths = $derived(
		segments
			.filter((seg) => seg.length >= 2)
			.map((seg) => {
				const first = seg[0];
				const last = seg[seg.length - 1];
				const topLine = seg
					.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
					.join(' ');
				return `${topLine} L ${last.x.toFixed(1)} ${(height - padY).toFixed(1)} L ${first.x.toFixed(1)} ${(height - padY).toFixed(1)} Z`;
			})
	);

	let lastPoint = $derived.by<Point | null>(() => {
		if (segments.length === 0 || values.at(-1) == null) return null;
		const lastSeg = segments[segments.length - 1];
		return lastSeg[lastSeg.length - 1] ?? null;
	});

	// Only animate newly appended readings, never a restored history or a changed limit.
	let stamp = $derived(timestamps?.at(-1));
	let previousStamp = untrack(() => stamp);
	let previousCount = untrack(() => values.length);
	let arrived = $state<number>();
	let plot: SVGGElement;
	$effect(() => {
		const next = stamp;
		if (next === previousStamp) return;
		const appended = timestamps?.at(-2) === previousStamp;
		const count = values.length;
		const rolling = count === previousCount;
		arrived = appended ? next : undefined;
		previousStamp = next;
		previousCount = count;
		if (!appended || count < 10 || hoveredPoint || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		// Move only the time axis. Growing histories compress, full histories scroll.
		const shift = (width - 2 * padX) / (count - 1);
		const from = rolling ? `translateX(${shift}px)` : `scaleX(${(count - 1) / (count - 2)})`;
		const slide = plot.animate([{ transform: from }, { transform: 'none' }], {
			duration: 180, easing: 'ease-out'
		});
		return () => slide.cancel();
	});
	let previousPoint = $derived(segments.at(-1)?.at(-2));
	let crossed = $derived(crossedThreshold(values.at(-2), values.at(-1), threshold?.value));

	function handlePointerMove(e: PointerEvent) {
		if (allPoints.length === 0) return;
		const svg = e.currentTarget as SVGSVGElement;
		const rect = svg.getBoundingClientRect();
		if (rect.width <= 0) return;
		const x = ((e.clientX - rect.left) / rect.width) * width;

		let best: Point | null = null;
		let bestDist = Infinity;
		for (const pt of allPoints) {
			const d = Math.abs(pt.x - x);
			if (d < bestDist) {
				bestDist = d;
				best = pt;
			}
		}
		if (e.pointerType === 'touch' && timestamps && best) {
			const time = timestamps[best.idx];
			selectedTime = e.type === 'pointerdown' && time === selectedTime ? null : time;
			hoverIdx = null;
		} else {
			selectedTime = null;
			hoverIdx = best?.idx ?? null;
		}
	}

	function handlePointerLeave() {
		hoverIdx = null;
	}

	const uid = $props.id();
	const gradId = `spark-grad-${uid}`;
</script>

<div class="w-full rounded-md text-muted-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-foreground" bind:clientWidth={containerWidth}>
	{#if allPoints.length > 1}
		<input
			type="range" class="sr-only" min="0" max={allPoints.length - 1}
			value={keyboardIndex ?? allPoints.length - 1}
			aria-label="Explore readings in {unit.trim()} with the arrow keys"
			aria-valuetext={hoveredPoint ? hoveredPoint.v.toFixed(decimals) + unit + ' ' + (hoveredTimeLabel ?? '') : undefined}
			onfocus={() => {
				selectedTime = null;
				keyboardIndex = allPoints.length - 1;
			}}
			oninput={event => keyboardIndex = event.currentTarget.valueAsNumber}
			onblur={() => keyboardIndex = null}
		/>
	{/if}
	<svg
		viewBox={`0 0 ${width} ${height}`}
		style:height="{height}px"
		class="block w-full cursor-crosshair touch-pan-y"
		preserveAspectRatio="xMidYMid meet"
		onpointerdown={handlePointerMove}
		onpointermove={handlePointerMove}
		onpointercancel={() => { selectedTime = null; hoverIdx = null; }}
		onpointerleave={handlePointerLeave}
		role="img"
		aria-label={valid.length ? `History in ${unit.trim()}, ${valid.length} readings, minimum ${stats.min.toFixed(decimals)}, maximum ${stats.max.toFixed(decimals)}` : 'Waiting for readings in ' + unit.trim()}
	>
		<defs>
			<linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0%" stop-color={color} stop-opacity="0.32" />
				<stop offset="100%" stop-color={color} stop-opacity="0.02" />
			</linearGradient>
		</defs>

		<!-- Subtle adaptive reference lines -->
		<line
			x1={padX}
			y1={padY}
			x2={width - padX}
			y2={padY}
			stroke="currentColor"
			stroke-opacity="0.16"
			stroke-dasharray="3 3"
		/>
		<line
			x1={padX}
			y1={height / 2}
			x2={width - padX}
			y2={height / 2}
			stroke="currentColor"
			stroke-opacity="0.12"
			stroke-dasharray="3 3"
		/>
		<line
			x1={padX}
			y1={height - padY}
			x2={width - padX}
			y2={height - padY}
			stroke="currentColor"
			stroke-opacity="0.16"
		/>

		<!-- Optional Firmware Threshold Reference Line -->
		{#if threshold && thresholdY !== null}
			<line
				x1={padX}
				y1={thresholdY}
				x2={width - padX}
				y2={thresholdY}
				stroke={threshold.color}
				stroke-opacity="0.65"
				stroke-width="1.2"
				stroke-dasharray="4 3"
			/>
		{/if}

		<g bind:this={plot} style:transform-origin={padX + 'px 0'}>
			{#each areaPaths as areaD}
				<path d={areaD} fill={`url(#${gradId})`} />
			{/each}
			{#if linePath}
				<path
					d={linePath}
					fill="none"
					stroke={color}
					stroke-width="2.1"
					stroke-linejoin="round"
					stroke-linecap="round"
				/>
			{/if}

			{#if lastPoint && arrived !== undefined}
				<g opacity={hoveredPoint ? 0 : 1}>
					{#key arrived}
						{#if previousPoint}
							<path class="incoming" d="M {previousPoint.x} {previousPoint.y} L {lastPoint.x} {lastPoint.y}"
								pathLength="1" stroke={color} stroke-width="3" fill="none" />
						{/if}
						<circle class="arrival" cx={lastPoint.x} cy={lastPoint.y} r="4" fill="none"
							stroke={crossed ? threshold?.color : color} stroke-width={crossed ? 3 : 1.5} />
						{#if crossed && thresholdY !== null}
							<line class="crossed" x1={padX} x2={width - padX} y1={thresholdY} y2={thresholdY}
								stroke={threshold?.color} stroke-width="2" />
						{/if}
					{/key}
				</g>
			{/if}
		</g>

		<!-- Hover crosshair & inspected sample marker -->
		{#if hoveredPoint}
			<line
				x1={hoveredPoint.x}
				y1={padY}
				x2={hoveredPoint.x}
				y2={height - padY}
				stroke={color}
				stroke-opacity="0.45"
				stroke-width="1.2"
				stroke-dasharray="2 2"
			/>
			<circle cx={hoveredPoint.x} cy={hoveredPoint.y} r="7.5" fill={color} fill-opacity="0.24" />
			<circle
				cx={hoveredPoint.x}
				cy={hoveredPoint.y}
				r="4"
				fill={color}
				stroke="var(--card)"
				stroke-width="1.6"
			/>
		{:else if lastPoint}
			<circle cx={lastPoint.x} cy={lastPoint.y} r="3.6" fill={color} />
			<circle cx={lastPoint.x} cy={lastPoint.y} r="7" fill={color} fill-opacity="0.22" />
		{/if}
	</svg>

	{#if start != null && end != null && start !== end}
		<div class="flex justify-between text-xs tabular-nums">
			<span>{clock(start)}</span><span>{clock(end)}</span>
		</div>
	{/if}
	<div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 tabular-nums {timestamps ? 'mt-2 text-[13px]' : 'mt-1 font-mono text-[11px]'}">
		{#if hoveredPoint}
			<span class="font-semibold text-foreground tabular-nums">
				{hoveredPoint.v.toFixed(decimals)}{unit}
			</span>
			<span>{hoveredTimeLabel ?? `sample #${hoveredPoint.idx + 1}`}</span>
			{#if selectedTime !== null}
				<button type="button" class="-my-1 min-h-7 px-1 text-foreground underline underline-offset-2"
					onclick={() => selectedTime = null}>Min / Max</button>
			{/if}
		{:else if valid.length > 0}
			<span>Min {stats.min.toFixed(decimals)}{unit}</span>
			<span>Max {stats.max.toFixed(decimals)}{unit}</span>
		{:else}
			<span>Waiting for readings…</span>
		{/if}
	</div>
	{#if threshold}
		<div class="mt-2 flex items-center gap-2 text-[13px] font-medium" style:color={threshold.color}>
			{#if thresholdY !== null}<span class="w-5 border-t-2 border-dashed border-current"></span>{/if}
			{threshold.label} {threshold.value}{unit}
		</div>
	{/if}
</div>

<style>
	.incoming, .arrival, .crossed { opacity: 0; }
	@media (prefers-reduced-motion: no-preference) {
		svg circle { transition: cx 90ms, cy 90ms; }
		.incoming { stroke-dasharray: 1; animation: draw var(--motion-hardware) ease-out; }
		.arrival { animation: arrive var(--motion-confirm) ease-out; }
		.crossed { animation: cross var(--motion-confirm) ease-out; }
	}
	@keyframes draw {
		from { stroke-dashoffset: 1; opacity: .8; }
		65% { stroke-dashoffset: 0; opacity: .6; }
	}
	@keyframes arrive {
		from { opacity: .6; }
		to { r: 12px; }
	}
	@keyframes cross { 35% { opacity: .95; } }
</style>
