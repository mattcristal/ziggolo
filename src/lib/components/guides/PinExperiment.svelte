<script lang="ts">
	import { Button } from '../ui/button';
	let duty = $state(0);
</script>

<div class="space-y-3">
	<div class="flex items-center gap-4 rounded-xl bg-[#141c2b] p-4 text-white">
		<span class="grid size-10 shrink-0 place-items-center rounded-full bg-slate-700">
			<span class="size-8 rounded-full bg-red-500 shadow-[0_0_16px_#f43f5e]" style:opacity={duty / 100}></span>
		</span>
		<div>Red LED · {duty === 0 ? 'Off' : duty === 100 ? 'On' : 'Dimmed'}
			<div class="mt-1 flex gap-1" aria-hidden="true">
				{#each Array(10) as _, i}<span class="h-4 w-2 rounded-sm {i < duty / 10 ? 'bg-orange-400' : 'bg-slate-600'}"></span>{/each}
			</div>
		</div>
	</div>
	<div class="flex flex-wrap gap-2">
		<Button variant="outline" aria-pressed={duty === 100} onclick={() => duty = 100}>Set pin high</Button>
		<Button variant="outline" aria-pressed={duty === 0} onclick={() => duty = 0}>Set pin low</Button>
	</div>
	<label class="block">Time on per cycle · {duty}%
		<input class="block h-9 w-full accent-orange-500" type="range" min="0" max="100" step="10" bind:value={duty} />
	</label>
	<p role="status">{duty === 100 ? 'A high signal on GPIO 7 keeps the red LED on.' : duty === 0 ?
		'A low signal keeps the LED off. Try setting the pin high.' :
		'The pin switches quickly. It stays high for ' + duty + '% of each cycle, so the light looks dimmer. This is pulse-width modulation (PWM).'}</p>
</div>
