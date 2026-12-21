import { error } from '@sveltejs/kit';
import { journey } from '$lib/learning/journey';
import type { PageLoad } from './$types';

export const entries = () => [{}, ...journey.map(({ id }) => ({ lesson: id }))];

export const load: PageLoad = ({ params }) => {
	const lesson = journey.find(item => item.id === params.lesson);
	if (params.lesson && !lesson) error(404, 'Unknown activity');
	return { route: { view: 'learn', lesson: lesson?.id } as const, lesson };
};
