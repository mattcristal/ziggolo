import { error } from '@sveltejs/kit';
import { glossary, termIds } from '$lib/data/glossary';
import { isTermId } from '$lib/data/termIds';
import type { PageLoad } from './$types';

export const entries = () => [{}, ...termIds.map(term => ({ term }))];

export const load: PageLoad = ({ params }) => {
	const term = params.term;
	if (term !== undefined && !isTermId(term)) error(404, 'Unknown glossary term');
	return { route: { view: 'reference', term } as const, entry: term && glossary[term] };
};
