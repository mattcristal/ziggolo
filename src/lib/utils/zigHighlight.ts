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

const TOKEN_RE =
	/(\/\/[^\n]*|"(?:\\.|[^"\\])*"|@[A-Za-z_][A-Za-z0-9_]*|\b0x[0-9A-Fa-f_]+\b|\b\d[\d_]*(?:\.[\d_]+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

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
		if (token.startsWith('//')) {
			out += `<span class="zig-comment">${escaped}</span>`;
		} else if (token.startsWith('"')) {
			out += `<span class="zig-string">${escaped}</span>`;
		} else if (token.startsWith('@')) {
			out += `<span class="zig-builtin">${escaped}</span>`;
		} else if (/^(0x|\d)/.test(token)) {
			out += `<span class="zig-number">${escaped}</span>`;
		} else if (ZIG_KEYWORDS.has(token)) {
			out += `<span class="zig-keyword">${escaped}</span>`;
		} else if (ZIG_TYPES.has(token)) {
			out += `<span class="zig-type">${escaped}</span>`;
		} else if (/^[A-Z][A-Z0-9_]{2,}$/.test(token)) {
			out += `<span class="zig-const">${escaped}</span>`;
		} else {
			out += escaped;
		}

		lastIdx = idx + token.length;
	}

	if (lastIdx < source.length) {
		out += escapeHtml(source.slice(lastIdx));
	}

	// Trailing newline ensures the pre overlay height matches textarea scroll height on empty final line
	return out + '\n';
}
