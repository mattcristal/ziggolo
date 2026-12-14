import { plugin } from 'bun';
import { readFileSync } from 'node:fs';
import { compile, compileModule } from 'svelte/compiler';

const tsTranspiler = new Bun.Transpiler({ loader: 'ts' });

plugin({
	name: 'svelte-5-bun-test',
	setup(build) {
		// Compile Svelte 5 rune modules (*.svelte.ts / *.svelte.js)
		build.onLoad({ filter: /\.svelte\.(ts|js)$/ }, ({ path }) => {
			const source = readFileSync(path, 'utf8');
			const jsSource = path.endsWith('.ts') ? tsTranspiler.transformSync(source) : source;
			const compiled = compileModule(jsSource, {
				filename: path,
				generate: 'client',
			});
			return {
				contents: compiled.js.code,
				loader: 'js',
			};
		});

		// Compile .svelte files (e.g. icon components imported by data modules)
		build.onLoad({ filter: /\.svelte$/ }, ({ path }) => {
			const source = readFileSync(path, 'utf8');
			const compiled = compile(source, {
				filename: path,
				generate: 'client',
			});
			return {
				contents: compiled.js.code,
				loader: 'js',
			};
		});
	},
});
