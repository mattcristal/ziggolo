<script lang="ts">
	interface Props {
		values: (number | null)[];
		color: string;
		unit: string;
		height?: number;
		minBound?: number;
		maxBound?: number;
		decimals?: number;
	}

	let {
		values,
		color,
		unit,
		height = 76,
		minBound,
		maxBound,
		decimals = 1,
	}: Props = $props();

	let containerWidth = $state(320);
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
		const span = Math.max(0.5, rawMax - rawMin);
		const lo = minBound !== undefined ? Math.min(minBound, rawMin) : rawMin - span * 0.15;
		const hi = maxBound !== undefined ? Math.max(maxBound, rawMax) : rawMax + span * 0.15;
		return { min: rawMin, max: rawMax, lo, hi: hi === lo ? lo + 1 : hi };
	});

	interface Point {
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
		const stepX = n > 1 ? usableW / (n - 1) : 0;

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
			const x = padX + i * stepX;
			const norm = (v - stats.lo) / (stats.hi - stats.lo);
			const y = padY + (1 - Math.max(0, Math.min(1, norm))) * usableH;
			current.push({ x, y, v });
		}
		if (current.length > 0) result.push(current);
		return result;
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
		if (segments.length === 0) return null;
		const lastSeg = segments[segments.length - 1];
		return lastSeg[lastSeg.length - 1] ?? null;
	});

	const uid = $props.id();
	const gradId = `spark-grad-${uid}`;
</script>

<div class="w-full text-muted-foreground" bind:clientWidth={containerWidth}>
	<svg
		viewBox={`0 0 ${width} ${height}`}
		style:height="{height}px"
		class="block w-full"
		preserveAspectRatio="xMidYMid meet"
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
		{#if lastPoint}
			<circle cx={lastPoint.x} cy={lastPoint.y} r="3.6" fill={color} />
			<circle cx={lastPoint.x} cy={lastPoint.y} r="7" fill={color} fill-opacity="0.22" />
		{/if}
	</svg>

	<div class="mt-1 flex justify-between font-mono text-[11px] text-muted-foreground">
		{#if valid.length > 0}
			<span>min {stats.min.toFixed(decimals)}{unit}</span>
			<span>max {stats.max.toFixed(decimals)}{unit}</span>
		{:else}
			<span>Waiting for samples...</span>
		{/if}
	</div>
</div>
