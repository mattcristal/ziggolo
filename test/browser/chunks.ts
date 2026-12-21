import { readFileSync } from 'node:fs';

// SvelteKit hashes client filenames. Resolve the actual production files for network failure tests.
export function chunk(component: string) {
	const manifest = JSON.parse(readFileSync('.svelte-kit/output/client/.vite/manifest.json', 'utf8'));
	return '/' + manifest['src/lib/components/' + component + '.svelte'].file;
}

export function routeChunk(route: string) {
	const html = readFileSync('.svelte-kit/output/prerendered/pages/' + route + '.html', 'utf8');
	const nodes = [...html.matchAll(/(_app\/immutable\/nodes\/[^"]+\.js)"/g)];
	const leaf = nodes.at(-1)?.[1];
	if (!leaf) throw new Error('Missing page module for ' + route);
	return '/' + leaf;
}
