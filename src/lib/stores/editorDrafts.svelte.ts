import { FIRMWARE_EXAMPLES } from '../sim/presets';

type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;

export function editorStorage(): StoragePort | undefined {
	try { return window.localStorage; } catch { return undefined; }
}

const prefix = 'ziggolo:editor:v1:';
const starter = FIRMWARE_EXAMPLES[0];
export const challengeId = 'guided-copy';

// Keep the playground's working files independent of the program on the device.
export class EditorDrafts {
	private files = $state<Record<string, string>>({});
	id = $state(starter.id);
	persistent = $state(false);

	constructor(private storage?: StoragePort) {
		if (!storage) return;
		try {
			for (const id of [...FIRMWARE_EXAMPLES.map(e => e.id), challengeId]) {
				const source = storage.getItem(prefix + id);
				if (source !== null) this.files[id] = source;
			}
			this.persistent = true;
			this.open(storage.getItem(prefix + 'file') ?? starter.id);
		} catch { /* Continue in memory when browser storage is blocked. */ }
	}

	private save(key: string, value: string) {
		try { this.storage?.setItem(prefix + key, value); }
		catch { this.persistent = false; }
	}

	get hasCopy() { return this.files[challengeId] !== undefined; }
	get example() {
		return FIRMWARE_EXAMPLES.find(e => e.id === this.id) ?? starter;
	}
	get code() { return this.files[this.id] ?? this.example.code; }
	set code(value: string) {
		this.files[this.id] = value;
		this.save(this.id, value);
	}

	open(id: string) {
		if (!FIRMWARE_EXAMPLES.some(e => e.id === id) && !(id === challengeId && this.hasCopy)) return;
		if (id === this.id) return;
		this.id = id;
		this.save('file', id);
	}

	copyChallenge(source: string) {
		this.files[challengeId] = source;
		this.save(challengeId, source);
		this.open(challengeId);
	}
}
