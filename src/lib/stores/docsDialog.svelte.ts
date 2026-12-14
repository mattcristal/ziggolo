import type { HardwareDocTopicId } from '$lib/data/hardwareDocs';
import type { ZiggoloEngine } from '$lib/sim/engine.svelte';

class DocsDialogStore {
	engine = $state.raw<ZiggoloEngine>();
	isOpen = $state(false);
	activeTopic = $state<HardwareDocTopicId>('rp2350');
	returnFocus: HTMLElement | null = null;
	activeTab = $state<'overview' | 'specs' | 'wiring'>('overview');

	open(
		topic: HardwareDocTopicId = 'rp2350',
		tab: 'overview' | 'specs' | 'wiring' = 'overview',
		returnFocus: HTMLElement | null = null,
		engine?: ZiggoloEngine,
	) {
		this.engine = engine;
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
