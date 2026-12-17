import { expect, test } from 'bun:test';
import {
	MODE_STORAGE_KEY, PLAYGROUND_PAGES, WELCOME_STORAGE_KEY,
	mainSection, readLastPlayground, rememberRoute, resolveRoute, routeHash,
} from './navigation';

function createStorage() {
	const map = new Map<string, string>();
	return {
		getItem: (key: string) => map.get(key) ?? null,
		setItem: (key: string, value: string) => map.set(key, value),
	};
}

test('opens Welcome for new users and My Board for users who completed the old onboarding', () => {
	expect(resolveRoute('', createStorage())).toEqual({ view: 'welcome' });
	expect(resolveRoute('', createStorage(), true)).toEqual({ view: 'playground', page: 'workbench' });
});

test('legacy workspace links and new destinations override the saved preference', () => {
	const storage = createStorage();
	rememberRoute({ view: 'learn' }, storage);
	for (const page of PLAYGROUND_PAGES) {
		expect(resolveRoute(`#${page}`, storage)).toEqual({ view: 'playground', page });
	}
	expect(resolveRoute('#playground', storage)).toEqual({ view: 'playground', page: 'workbench' });
	expect(resolveRoute('#welcome', storage)).toEqual({ view: 'welcome' });
	expect(resolveRoute('#reference', storage)).toEqual({ view: 'reference' });
	expect(resolveRoute('#learn', storage)).toEqual({ view: 'learn' });
});

test('preserves the workspace preference and console tab when visiting Welcome or Reference', () => {
	const storage = createStorage();
	const consoleRoute = { view: 'playground', page: 'console', consoleTab: 'i2c' } as const;
	expect(routeHash(consoleRoute)).toBe('#console/i2c');
	rememberRoute(consoleRoute, storage);
	rememberRoute({ view: 'reference' }, storage);
	rememberRoute({ view: 'welcome' }, storage);
	expect(storage.getItem(WELCOME_STORAGE_KEY)).toBe('1');
	expect(storage.getItem(MODE_STORAGE_KEY)).toBe('playground');
	expect(readLastPlayground(storage)).toEqual(consoleRoute);
	expect(resolveRoute('', storage)).toEqual(consoleRoute);

	rememberRoute({ view: 'learn' }, storage);
	expect(resolveRoute('', storage)).toEqual({ view: 'learn' });
	expect(readLastPlayground(storage)).toEqual(consoleRoute);
});

test('resolves explicit links when storage is disabled', () => {
	const storage = {
		getItem() { throw new Error('Storage disabled'); },
		setItem() { throw new Error('Storage disabled'); },
	};
	expect(() => rememberRoute({ view: 'learn' }, storage)).not.toThrow();
	expect(resolveRoute('#environment', storage)).toEqual({ view: 'playground', page: 'environment' });
	expect(resolveRoute('', storage)).toEqual({ view: 'welcome' });
});

test('workshop links stay accessible under Learn', () => {
	for (const hash of ['#workshop', '#workshop/board', '#workshop/live']) {
		const route = resolveRoute(hash);
		expect(mainSection(route)).toBe('learn');
		expect(routeHash(route)).toBe(hash);
	}
});
