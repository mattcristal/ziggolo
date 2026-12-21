import { readFileSync } from 'node:fs';
import { checkBundleBudget } from './bundleBudget';

const output = '.svelte-kit/output';
const client = output + '/client';
const manifest: Record<string, { file: string; imports?: string[] }> = JSON.parse(
	readFileSync(client + '/.vite/manifest.json', 'utf8')
);

// Kit marks every route as an entry. Only the modules preloaded by Welcome
// and their static dependencies count towards the initial download.
const html = readFileSync(output + '/prerendered/pages/index.html', 'utf8');
const startup = new Set([...html.matchAll(/href="\.\/([^"]+\.js)" rel="modulepreload"/g)].map(match => match[1]));
const chunks = Object.values(manifest).filter(chunk => chunk.file.endsWith('.js')).map(chunk => ({
	fileName: chunk.file,
	code: readFileSync(client + '/' + chunk.file, 'utf8'),
	imports: (chunk.imports ?? []).map(key => manifest[key].file),
	isEntry: startup.has(chunk.file),
}));
const { bytes, gzipBytes } = checkBundleBudget(chunks);
console.log(`Welcome startup JS is ${bytes} bytes (${gzipBytes} gzip).`);
