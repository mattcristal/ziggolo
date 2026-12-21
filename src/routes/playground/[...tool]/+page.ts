import { error } from '@sveltejs/kit';
import { PLAYGROUND_PAGES, type PlaygroundRoute } from '$lib/stores/navigation';
import type { PageLoad } from './$types';

export const ssr = false;

export const entries = () => [
	...PLAYGROUND_PAGES.map(page => ({ tool: page === 'workbench' ? '' : page })),
	{ tool: 'console/i2c' },
];

export const load: PageLoad = ({ params }) => {
	const tool = params.tool || 'workbench';
	const i2c = tool === 'console/i2c';
	const page = PLAYGROUND_PAGES.find(item => item === (i2c ? 'console' : tool));
	if (!page) error(404, 'Unknown Playground tool');
	const route: PlaygroundRoute = { view: 'playground', page, consoleTab: i2c ? 'i2c' : undefined };
	return { route };
};
