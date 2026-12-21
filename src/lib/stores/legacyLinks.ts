import { isTermId } from '../data/termIds';
import { journey } from '../learning/journey';
import { readPlayground, preferredRoute, type AppRoute, type NavigationStorage } from './navigation';

function readRoute(hash: string): AppRoute | undefined {
	const value = hash.slice(1);
	if (value === 'welcome' || value === 'learn' || value === 'reference') return { view: value };
	const destination = value.slice(value.indexOf('/') + 1);
	if (value.startsWith('reference/') && isTermId(destination)) return { view: 'reference', term: destination };
	if (value.startsWith('learn/') && journey.some(item => item.id === destination)) return { view: 'learn', lesson: destination };
	return readPlayground(hash);
}

export function resolveRoute(hash: string, storage?: NavigationStorage, legacyCompleted = false): AppRoute {
	return readRoute(hash) ?? preferredRoute(storage, legacyCompleted);
}
