import { expect, test } from 'bun:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { paths } from '../routes';

const output = process.env.VERCEL ? '.vercel/output/static' : 'build';

test('the static deployment contains exactly the public routes and no server runtime', () => {
	const files = readdirSync(output, { recursive: true, encoding: 'utf8' });
	const html = files.filter(file => file.endsWith('.html')).sort();
	const expected = paths.map(path => path === '/' ? 'index.html' : path.slice(1) + '.html');
	expect(html).toEqual(expected.sort());
	expect(files).not.toContain('server');
	expect(files).not.toContain('node_modules');
});

test('all client bundles, including lazy imports and their styles, are deployed intact', () => {
	const client = '.svelte-kit/output/client';
	const manifest: Record<string, { file: string; css?: string[]; assets?: string[] }> =
		JSON.parse(readFileSync(client + '/.vite/manifest.json', 'utf8'));
	const files = new Set(Object.values(manifest).flatMap(entry => [entry.file, ...(entry.css ?? []), ...(entry.assets ?? [])]));
	expect([...files].some(file => file.endsWith('.js'))).toBe(true);
	expect([...files].some(file => file.endsWith('.css'))).toBe(true);
	for (const file of files) {
		const original = readFileSync(client + '/' + file);
		expect(original.length, file).toBeGreaterThan(0);
		expect(readFileSync(output + '/' + file).equals(original), file).toBe(true);
	}
});

if (process.env.VERCEL) {
	test('Vercel maps every clean URL to static HTML without a catch-all rewrite', () => {
		const config = JSON.parse(readFileSync('.vercel/output/config.json', 'utf8'));
		expect(config.version).toBe(3);
		expect(existsSync('.vercel/output/functions')).toBe(false);
		for (const path of paths) {
			const name = path.slice(1);
			expect(config.overrides[(name || 'index') + '.html']?.path, path).toBe(name);
		}
		expect(config.routes).toContainEqual({ handle: 'filesystem' });
		for (const route of config.routes) {
			if (!route.dest) continue;
			expect(paths, route.src).toContain(route.src);
			expect(route.dest).toBe(route.src + '/');
		}
	});
}
