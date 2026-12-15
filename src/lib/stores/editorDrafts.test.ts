import { expect, test } from 'bun:test';
import { FIRMWARE_EXAMPLES } from '../sim/presets';
import { EditorDrafts, challengeId } from './editorDrafts.svelte';

test('example selection, invalid drafts and the guided copy survive reopening independently', () => {
	const data = new Map<string, string>();
	const storage = {
		getItem: (key: string) => data.get(key) ?? null,
		setItem: (key: string, value: string) => { data.set(key, value); }
	};
	const files = new EditorDrafts(storage);
	files.code = 'my unfinished draft';
	files.open(FIRMWARE_EXAMPLES[1].id);
	expect(files.code).toBe(FIRMWARE_EXAMPLES[1].code);
	files.code = '';
	files.copyChallenge('challenge');
	const restored = new EditorDrafts(storage);
	expect(restored.id).toBe(challengeId);
	expect(restored.code).toBe('challenge');
	restored.open(FIRMWARE_EXAMPLES[0].id);
	expect(restored.code).toBe('my unfinished draft');
	restored.open('not-a-file');
	expect(restored.code).toBe('my unfinished draft');
	restored.open(FIRMWARE_EXAMPLES[1].id);
	expect(restored.code).toBe('');
});

test('blocked storage keeps edits available in memory', () => {
	const files = new EditorDrafts({
		getItem: () => null,
		setItem: () => { throw new Error('Storage unavailable'); },
	});
	files.code = 'draft';
	files.open('i2c_bus_scan');
	files.open('sensor_dashboard');
	expect(files.code).toBe('draft');
	expect(files.persistent).toBe(false);
});
