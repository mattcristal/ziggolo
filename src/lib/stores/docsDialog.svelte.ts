import type { HardwareDocTopicId } from '$lib/data/hardwareDocs';

class DocsDialogStore {
	isOpen = $state(false);
	activeTopic = $state<HardwareDocTopicId>('rp2350');
	returnFocus: HTMLElement | null = null;
	activeTab = $state<'overview' | 'specs' | 'wiring'>('overview');

	open(
		topic: HardwareDocTopicId = 'rp2350',
		tab: 'overview' | 'specs' | 'wiring' = 'overview',
		returnFocus: HTMLElement | null = null,
	) {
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
