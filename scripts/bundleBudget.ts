import { gzipSync } from 'node:zlib';

const maxBytes = 500_000;
const maxGzipBytes = 160_000;

interface Chunk {
	fileName: string;
	code: string;
	imports: readonly string[];
	isEntry: boolean;
}

export function checkBundleBudget(chunks: Chunk[]) {
	const byName = new Map(chunks.map(chunk => [chunk.fileName, chunk]));
	const visited = new Set<string>();
	let bytes = 0;
	let gzipBytes = 0;

	// Static dependencies are downloaded with the entry. Count shared files once.
	function visit(fileName: string) {
		const chunk = byName.get(fileName);
		if (!chunk || visited.has(fileName)) return;
		visited.add(fileName);
		bytes += Buffer.byteLength(chunk.code);
		gzipBytes += gzipSync(chunk.code).byteLength;
		chunk.imports.forEach(visit);
	}

	for (const chunk of chunks) {
		const size = Buffer.byteLength(chunk.code);
		if (size >= maxBytes) {
			throw new Error(`${chunk.fileName} is ${size} bytes. Each JS chunk must be below ${maxBytes} bytes.`);
		}
		if (chunk.isEntry) visit(chunk.fileName);
	}
	if (!visited.size) throw new Error('No JavaScript entry found for the bundle budget.');
	if (bytes >= maxBytes || gzipBytes >= maxGzipBytes) {
		throw new Error(`Startup JS is ${bytes} bytes (${gzipBytes} gzip). Keep it below ${maxBytes} bytes (${maxGzipBytes} gzip).`);
	}
	return { bytes, gzipBytes };
}
