import { termIds } from '../src/lib/data/glossary';
import { journey } from '../src/lib/learning/journey';
import { PLAYGROUND_PAGES, playgroundPath } from '../src/lib/stores/navigation';

export const paths = [
	'/', '/learn', '/reference',
	...journey.map(item => '/learn/' + item.id),
	...termIds.map(term => '/reference/' + term),
	...PLAYGROUND_PAGES.map(page => playgroundPath(page)), playgroundPath('console', 'i2c'),
];
