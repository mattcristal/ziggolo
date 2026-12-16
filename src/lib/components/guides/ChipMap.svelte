<script lang="ts">
	import { parts, extraRows, type PartId } from '$lib/data/rp2350';

	let { detailed, selected, select, highlights, replay }: {
		detailed: boolean;
		selected?: PartId;
		highlights?: string[];
		replay?: { led?: string; reply?: boolean };
		select?: (id: PartId, pointer?: boolean) => void;
	} = $props();

	const top = $derived<PartId[]>(['core0', replay ? 'timers' : 'core1', 'flash']);
	const bottom: PartId[] = ['sram', 'i2c', 'gpio'];
	const hints: Partial<Record<PartId, string>> = {
		timers: 'Wait', core0: 'Processor', core1: 'Processor', flash: 'Program',
		sram: 'Memory', i2c: 'Sensors', gpio: 'Pins'
	};
	const rows = $derived(detailed ? [...extraRows, bottom] : [bottom]);
	const last = $derived(214 + (rows.length - 1) * 64);
	const active = (id: PartId) => highlights ? highlights.includes(id) : selected === id || selected === 'bus';
</script>

{#snippet block(id: PartId, x: number, y: number)}
	{@const bus = id === 'bus'}
	{@const w = bus ? 296 : 92}
	{@const hint = hints[id]}
	<g transform="translate({x} {y})" role="button" tabindex="0"
		aria-label="{parts[id].label} — {parts[id].job}" aria-pressed={highlights ? active(id) : selected === id}
		class="part" class:dim={!active(id) && !bus}
		onclick={() => select?.(id, true)}
		onkeydown={(event) => {
			if (event.key === 'Enter' || event.key === ' ') {
				event.preventDefault();
				select?.(id);
			}
		}}>
		<rect width={w} height={bus ? 44 : 50} rx="7" class:bus />
		{#if bus}
			<path d="M12 19h68m-68 6h68m136-6h68m-68 6h68" stroke="currentColor" opacity=".65" />
		{/if}
		<text x={w/2} y={bus ? 27 : hint ? 21 : 30}>{parts[id].label}</text>
		{#if hint}<text x={w/2} y="39" class="hint">{hint}</text>{/if}
	</g>
{/snippet}

<svg viewBox={highlights ? "0 55 340 234" : `0 0 340 ${last+130}`} role="group" aria-label="RP2350 components" class="mx-auto w-full max-w-[410px] rounded-xl">
	<rect x="7" y="58" width="326" height={last+24} rx="15" fill="#152840" stroke="#7186a1" />
	<circle cx="18" cy="69" r="3" fill="#ff994d"/>
	<text x="16" y="34" text-anchor="start" fill="#b9c9de" font-size="15" font-weight="700" letter-spacing="2">RP2350</text>
	{#each Array(12) as _, i}
		<path d="M0 {85+i*(last-19)/11}h7m326 0h7" stroke="#9eacbd" stroke-width="5"/>
	{/each}
	<g class="traces">
		<path class:lit={active('flash')} d="M272 43V80"/>
		{#each top as id, i}
			<path class:lit={active(id)} d="M{68+i*102} 130v20"/>
		{/each}
		{#each rows as row, r}
			{@const y = 214 + r*64}
			{#if r > 0}
				<path class:lit={rows.slice(r).some(ids => ids.some(active))}
					d={r === 1 ? 'M22 172H14V'+(y-7) : 'M14 '+(y-71)+'v64'}/>
			{/if}
			{#each row as id, i}
				{#if r > 0}
					<path class:lit={row.slice(i).some(active)}
						d="M{i === 0 ? 14 : 68+(i-1)*102} {y-7}H{68+i*102}"/>
				{/if}
				<path class:lit={active(id)} d="M{68+i*102} {y}v-{r === 0 ? 20 : 7}"/>
			{/each}
		{/each}
		<path class:lit={active('i2c') && replay?.reply !== false} class:missing={replay?.reply === false} d="M166 {last+50}v42m8 0v-42"/>
		<path class:lit={active('gpio')} d="M272 {last+50}v42"/>
	</g>
	{#each top as id, i}
		{@render block(id, 22+i*102, 80)}
	{/each}
	{@render block('bus', 22, 150)}
	{#each rows as row, r}
		{#each row as id, i}
			{@render block(id, 22+i*102, 214+r*64)}
		{/each}
	{/each}
	<g fill="#e1edfc" font-size="14" font-weight="550" aria-hidden="true">
		<g transform="translate(203 12)">
			<path d="M0 2h30M0 29h30" stroke="#c2ccda" stroke-width="4" stroke-dasharray="4 4"/>
			<rect x="-2" y="5" width="32" height="21" rx="3" fill="#253b55" stroke="#96abc6"/>
			<circle cx="4" cy="11" r="2" fill="#fab673"/>
			<text x="38" y="20">External flash</text>
		</g>
		<g transform="translate(170 {last+105})">
			{#if replay && selected === 'i2c'}
				<circle r="20" fill="none" stroke="#ff994d" stroke-width="2" />
				{#if replay.reply === false}
					<path d="M-7 -7L7 7M7 -7L-7 7" stroke="#fda4af" stroke-width="4" />
				{:else}
					<path class="signal" class:reply={replay.reply} d="M-6 -31L0 -25L6 -31" fill="none" stroke="white" stroke-width="3" />
				{/if}
			{/if}
			{#if replay && selected === 'gpio'}<circle cx="102" r="18" fill="none" stroke="#ff994d" stroke-width="2" />{/if}
			<rect x="-16" y="-13" width="32" height="26" rx="4" fill="#14675f" stroke="#70dfcf"/>
			<circle r="8" fill="#0c2535" stroke="#a2e8de"/>
			<circle r="4" fill="#8adbd6"/>
			<text x="-24" y="5" text-anchor="end">{replay ? 'Sensors' : 'Light sensor'}</text>
			<path d="M93 8v-12a9 9 0 0 1 18 0v12Z" fill={replay ? replay.led ?? '#304c6c' : '#fc6462'} stroke={replay ? '#c2ccda' : '#ffc2a3'}/>
			<path d="M90 9h24" stroke="#ee9c97" stroke-width="3"/>
			<text x="120" y="5">LED</text>
		</g>
	</g>
</svg>

<style>
	svg { background: #0a1629; }
	.part { cursor: pointer; color: white; text-anchor: middle; outline: none; }
	.part rect { fill: #304c6c; stroke: #7794b6; }
	.part .bus { fill: #19515c; stroke: #59cbbd; }
	.part text { fill: currentColor; font-size: 15px; font-weight: 650; }
	.part .hint { font-size: 13px; font-weight: 450; }
	.dim { opacity: .8; }
	.part:is(:hover, :focus-visible) { opacity: 1; }
	.part[aria-pressed=true] { color: #141d2a; }
	.part[aria-pressed=true] rect { fill: #ff994d; stroke: #ffd1a5; }
	.part:is(:hover, :focus-visible) rect { stroke: white; stroke-width: 3; }
	.traces { fill: none; stroke: #68819e; stroke-width: 2; }
	.traces .missing { stroke: #fda4af; stroke-dasharray: 4; }
	.signal { transform-origin: 0 -28px; }
	.reply { transform: rotate(180deg); }
	.traces .lit { stroke: #ffab5d; stroke-width: 3; }
	@media (prefers-reduced-motion: no-preference) {
		.signal { animation: request .7s ease-out; }
		.signal.reply { animation-direction: reverse; }
		@keyframes request { from { translate: 0 -16px; } to { translate: 0; } }
		.lit { animation: trace .7s ease-out; }
		@keyframes trace {
			from { stroke-dasharray: 4 5; stroke-dashoffset: 27; }
			to { stroke-dasharray: 9 0; stroke-dashoffset: 0; }
		}
	}
</style>
