import { expect, test } from 'bun:test';
import { gzipSync } from 'node:zlib';
import { checkBundleBudget } from './bundleBudget';

function chunk(fileName: string, code: string, imports: string[] = []) {
	return { fileName, code, imports, isEntry: fileName === 'main.js' };
}

test('startup follows static imports once, even through cycles, and gzips files separately', () => {
	const main = chunk('main.js', 'start', ['ui.js', 'shared.js']);
	const ui = chunk('ui.js', 'interface', ['shared.js']);
	const shared = chunk('shared.js', '…', ['ui.js']);
	const deferred = chunk('editor.js', 'edit');
	expect(checkBundleBudget([main, ui, shared, deferred])).toEqual({
		bytes: 17,
		gzipBytes: [main, ui, shared].reduce((sum, file) => sum + gzipSync(file.code).byteLength, 0),
	});
});

test('splitting a large startup script into static imports still fails the budget', () => {
	const code = 'x'.repeat(250_000);
	expect(() => checkBundleBudget([chunk('main.js', code, ['ui.js']), chunk('ui.js', code)])).toThrow('Startup JS');
});

test('the chunk limit also applies to deferred files', () => {
	expect(() => checkBundleBudget([chunk('main.js', 'start'), chunk('editor.js', 'x'.repeat(500_000))])).toThrow('editor.js');
});

test('the compressed startup budget is independent of the minified limit', () => {
	const code = Array.from({ length: 95_000 }, (_, i) => i.toString(36)).join(',');
	expect(code.length).toBeLessThan(500_000);
	expect(() => checkBundleBudget([chunk('main.js', code)])).toThrow('gzip');
});
