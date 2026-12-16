import type { FeatherPinSpec } from '$lib/data/featherPinout';
import type { HardwareDocTopicId } from '$lib/data/hardwareDocs';
import type { ZiggoloEngine } from '$lib/sim/engine.svelte';

export type HardwareTab = 'overview' | 'explore' | 'specs' | 'wiring';

class DocsDialogStore {
	pin = $state.raw<FeatherPinSpec>();
	engine = $state.raw<ZiggoloEngine>();
	isOpen = $state(false);
	activeTopic = $state<HardwareDocTopicId>('rp2350');
	returnFocus: HTMLElement | SVGElement | null = null;
	activeTab = $state<HardwareTab>('overview');

	open(
		topic: HardwareDocTopicId = 'rp2350',
		tab: HardwareTab = 'overview',
		returnFocus: HTMLElement | SVGElement | null = null,
		engine?: ZiggoloEngine,
		pin?: FeatherPinSpec,
	) {
		this.engine = engine;
		this.pin = pin;
		this.returnFocus = returnFocus;
		this.activeTopic = topic;
		this.activeTab = tab;
		this.isOpen = true;
	}

	close() {
		this.isOpen = false;
	}
}

export const docsDialog = new DocsDialogStore();
