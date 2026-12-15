const ZIG_KEYWORDS = new Set([
	'pub',
	'const',
	'var',
	'fn',
	'if',
	'else',
	'while',
	'for',
	'try',
	'catch',
	'orelse',
	'return',
	'and',
	'or',
	'continue',
	'break',
	'switch',
	'struct',
	'enum',
	'union',
	'error',
	'true',
	'false',
	'null',
	'undefined',
	'void',
	'noreturn',
	'comptime',
	'defer',
	'errdefer',
]);

const ZIG_TYPES = new Set([
	'u1',
	'u4',
	'u7',
	'u8',
	'u16',
	'u32',
	'u64',
	'i8',
	'i16',
	'i32',
	'i64',
	'f32',
	'f64',
	'bool',
	'usize',
	'isize',
	'anyerror',
]);

function escapeHtml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');
}

export const TOKEN_RE =
	/(\/\/[^\n]*|"(?:\\.|[^"\\])*"|@[A-Za-z_][A-Za-z0-9_]*|\b0x[0-9A-Fa-f_]+\b|\b\d[\d_]*(?:\.[\d_]+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

export function zigToken(token: string) {
	if (token.startsWith('//')) return 'comment';
	if (token.startsWith('"')) return 'string';
	if (token.startsWith('@')) return 'builtin';
	if (/^(0x|\d)/.test(token)) return 'number';
	if (ZIG_KEYWORDS.has(token)) return 'keyword';
	if (ZIG_TYPES.has(token)) return 'type';
	if (/^[A-Z][A-Z0-9_]{2,}$/.test(token)) return 'const';
	return null;
}

export function highlightZig(source: string): string {
	let out = '';
	let lastIdx = 0;

	for (const match of source.matchAll(TOKEN_RE)) {
		const idx = match.index ?? 0;
		const token = match[0];

		if (idx > lastIdx) {
			out += escapeHtml(source.slice(lastIdx, idx));
		}

		const escaped = escapeHtml(token);
		const kind = zigToken(token);
		out += kind ? `<span class="zig-${kind}">${escaped}</span>` : escaped;

		lastIdx = idx + token.length;
	}

	if (lastIdx < source.length) {
		out += escapeHtml(source.slice(lastIdx));
	}

	// Trailing newline ensures the pre overlay height matches textarea scroll height on empty final line
	return out + '\n';
}
