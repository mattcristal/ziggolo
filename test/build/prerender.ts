import { expect, test } from 'bun:test';
import { readFileSync, statSync } from 'node:fs';
import { blinkFile, firmwareFile, lightAddresses, weatherAddresses } from '../../src/lib/data/boardSetup';
import { glossary, termIds } from '../../src/lib/data/glossary';
import { journey } from '../../src/lib/learning/journey';
import { PLAYGROUND_PAGES, playgroundPath } from '../../src/lib/stores/navigation';

// Run explicitly after the static adapter finishes. Unit tests can run on a clean checkout.
const output = process.env.VERCEL ? '.vercel/output/static' : 'build';
const origin = 'https://ziggolo.test';
const fileFor = (path: string) => output + (path === '/' ? '/index' : path) + '.html';

function inspect(path: string) {
	const html = readFileSync(fileFor(path), 'utf8');
	const meta = new Map<string, string>();
	const links: string[] = [];
	let title = '';
	let main = '';
	new HTMLRewriter()
		.on('title', { text(chunk) { title += chunk.text; } })
		.on('main', { text(chunk) { main += chunk.text; } })
		.on('meta[content]', { element(tag) {
			const key = tag.getAttribute('name') ?? tag.getAttribute('property');
			if (key) meta.set(key, tag.getAttribute('content')!.trim());
		} })
		.on('[href]', { element(tag) { links.push(tag.getAttribute('href')!); } })
		.transform(html);
	for (const href of links) {
		const url = new URL(href, origin + path);
		if (url.origin !== origin) continue;
		const target = decodeURIComponent(url.pathname);
		const found = [fileFor(target), output + target].some(file => statSync(file, { throwIfNoEntry: false })?.isFile());
		expect(found, path + ' links to ' + href).toBe(true);
	}
	return { title: title.trim(), main, meta, html };
}

const content = [
	{ path: '/', text: 'room monitor' },
	{ path: '/learn', text: 'Your learning path' },
	{ path: '/reference', text: 'Glossary' },
	...journey.map(lesson => ({ path: '/learn/' + lesson.id, text: lesson.steps[0].text })),
	...termIds.map(id => ({ path: '/reference/' + id, text: glossary[id].definition })),
];

test('every activity and definition ships readable HTML and distinct page metadata', () => {
	const titles = new Set<string>();
	for (const { path, text } of content) {
		const { main, title, meta } = inspect(path);
		expect(main, path).toContain(text.replaceAll('&', '&amp;').replaceAll('<', '&lt;'));
		expect(main, path).not.toMatch(/\b(?:NaN|undefined)\b/);
		expect(title, path).toBeTruthy();
		expect(titles.has(title), path + ' repeats ' + title).toBe(false);
		titles.add(title);
		expect(meta.get('description'), path).toBeTruthy();
		expect(meta.get('og:title'), path).toBe(title);
		expect(meta.get('og:description'), path).toBe(meta.get('description'));
	}
});

test('each client-only Playground tool has a bootable entry page', () => {
	for (const path of [...PLAYGROUND_PAGES.map(page => playgroundPath(page)), playgroundPath('console', 'i2c')]) {
		const { html } = inspect(path);
		expect(html, path).toMatch(/import\("[^"]*_app\/immutable\/entry\/start\.[^"]+\.js"\)/);
	}
});

test('the adapter copies Blink and every sensor firmware combination intact', () => {
	const files = [blinkFile, ...lightAddresses.flatMap(light => weatherAddresses.map(weather => firmwareFile(light, weather)))];
	for (const file of files) {
		const source = readFileSync('public/firmware/' + file);
		expect(readFileSync(output + '/firmware/' + file).equals(source), file).toBe(true);
	}
});
