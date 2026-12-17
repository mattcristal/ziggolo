import { workshopSteps } from '../learning/workshop';
import { isTermId, type TermId } from '../data/glossary';
import { journey } from '../learning/journey';

export const PLAYGROUND_PAGES = ['workbench', 'code', 'console', 'environment', 'dashboard'] as const;
export type PageTab = (typeof PLAYGROUND_PAGES)[number];
export type ConsoleTab = 'serial' | 'i2c';

export type PlaygroundRoute = { view: 'playground'; page: PageTab; consoleTab?: ConsoleTab };
export type AppRoute = { view: 'welcome' } | { view: 'workshop'; lesson?: string } | { view: 'learn'; lesson?: string } | { view: 'reference'; term?: TermId } | PlaygroundRoute;

export function mainSection(route?: AppRoute) {
	return route?.view === 'workshop' ? 'learn' : route?.view;
}

export const WELCOME_STORAGE_KEY = 'ziggolo:welcome-complete';
export const MODE_STORAGE_KEY = 'ziggolo:preferred-mode';
export const PLAYGROUND_STORAGE_KEY = 'ziggolo:playground-page';

type NavigationStorage = Pick<Storage, 'getItem' | 'setItem'>;

function isPlaygroundPage(value: string): value is PageTab {
	return PLAYGROUND_PAGES.some((page) => page === value);
}

function readRoute(hash: string): AppRoute | undefined {
	const value = hash.slice(1);
	if (value === 'welcome' || value === 'workshop' || value === 'learn' || value === 'reference') return { view: value };
	const destination = value.slice(value.indexOf('/') + 1);
	if (value.startsWith('workshop/') && workshopSteps.includes(destination)) return { view: 'workshop', lesson: destination };
	if (value.startsWith('reference/') && isTermId(destination)) return { view: 'reference', term: destination };
	if (value.startsWith('learn/') && journey.some(item => item.id === destination)) return { view: 'learn', lesson: destination };
	if (value === 'playground') return { view: 'playground', page: 'workbench' };
	if (value === 'console/i2c') return { view: 'playground', page: 'console', consoleTab: 'i2c' };
	if (isPlaygroundPage(value)) return { view: 'playground', page: value };
}

export function routeHash(route: AppRoute): string {
	if (route.view === 'reference' && route.term) return `#reference/${route.term}`;
	if ((route.view === 'learn' || route.view === 'workshop') && route.lesson) return `#${route.view}/${route.lesson}`;
	if (route.view !== 'playground') return `#${route.view}`;
	return route.page === 'console' && route.consoleTab === 'i2c' ? '#console/i2c' : `#${route.page}`;
}

export function readLastPlayground(storage?: NavigationStorage): PlaygroundRoute {
	try {
		const route = readRoute(storage?.getItem(PLAYGROUND_STORAGE_KEY) ?? '');
		if (route?.view === 'playground') return route;
	} catch {
		// Storage may be blocked.
	}
	return { view: 'playground', page: 'workbench' };
}

export function resolveRoute(hash: string, storage?: NavigationStorage, legacyCompleted = false): AppRoute {
	const explicit = readRoute(hash);
	if (explicit) return explicit;
	try {
		if (storage?.getItem(WELCOME_STORAGE_KEY) === '1') {
			return storage.getItem(MODE_STORAGE_KEY) === 'learn' ? { view: 'learn' } : readLastPlayground(storage);
		}
	} catch {
		// Storage may be blocked.
	}
	return legacyCompleted ? { view: 'playground', page: 'workbench' } : { view: 'welcome' };
}

export function rememberRoute(route: AppRoute, storage?: NavigationStorage): void {
	if (route.view !== 'learn' && route.view !== 'playground') return;
	try {
		storage?.setItem(MODE_STORAGE_KEY, route.view);
		if (route.view === 'playground') storage?.setItem(PLAYGROUND_STORAGE_KEY, routeHash(route));
		storage?.setItem(WELCOME_STORAGE_KEY, '1');
	} catch {
		// Navigation remains available without storage.
	}
}
