import { afterEach, describe, expect, test } from 'bun:test';
import { docsDialog } from './docsDialog.svelte';

afterEach(() => {
	docsDialog.close();
	docsDialog.activeTopic = 'rp2350';
	docsDialog.activeTab = 'overview';
});

describe('docsDialog store', () => {
	test('starts closed with default rp2350 topic and overview tab', () => {
		expect(docsDialog.isOpen).toBe(false);
		expect(docsDialog.activeTopic).toBe('rp2350');
		expect(docsDialog.activeTab).toBe('overview');
	});

	test('opens with default arguments when called without parameters', () => {
		docsDialog.open();
		expect(docsDialog.isOpen).toBe(true);
		expect(docsDialog.activeTopic).toBe('rp2350');
		expect(docsDialog.activeTab).toBe('overview');
	});

	test('opens requested topic and tab and closes cleanly while retaining topic', () => {
		docsDialog.open('bme280', 'wiring');
		expect(docsDialog.isOpen).toBe(true);
		expect(docsDialog.activeTopic).toBe('bme280');
		expect(docsDialog.activeTab).toBe('wiring');

		docsDialog.open('bh1750', 'specs');
		expect(docsDialog.activeTopic).toBe('bh1750');
		expect(docsDialog.activeTab).toBe('specs');

		docsDialog.close();
		expect(docsDialog.isOpen).toBe(false);
		expect(docsDialog.activeTopic).toBe('bh1750');
		expect(docsDialog.activeTab).toBe('specs');
	});
});
