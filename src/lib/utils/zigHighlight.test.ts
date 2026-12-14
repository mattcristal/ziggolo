import { describe, expect, it } from 'bun:test';
import { highlightZig } from './zigHighlight';

describe('highlightZig', () => {
	it('highlights Zig keywords, types, builtins, hex literals, strings, constants, and comments', () => {
		const src = [
			'// sensor config',
			'const std = @import("std");',
			'pub const BH1750_ADDR: u7 = 0x23;',
		].join('\n');

		const html = highlightZig(src);
		expect(html).toContain('<span class="zig-comment">// sensor config</span>');
		expect(html).toContain('<span class="zig-keyword">const</span>');
		expect(html).toContain('<span class="zig-builtin">@import</span>');
		expect(html).toContain('<span class="zig-string">"std"</span>');
		expect(html).toContain('<span class="zig-const">BH1750_ADDR</span>');
		expect(html).toContain('<span class="zig-type">u7</span>');
		expect(html).toContain('<span class="zig-number">0x23</span>');
		expect(html.endsWith('\n')).toBe(true);
	});

	it('escapes HTML special characters safely', () => {
		const html = highlightZig('if (a < b && b > 0) {} // <script>');
		expect(html).not.toContain('<script>');
		expect(html).toContain('&lt;script&gt;');
		expect(html).toContain('&lt;');
		expect(html).toContain('&amp;&amp;');
		expect(html).toContain('&gt;');
	});

	it('handles escaped quotes in strings, underscored/float numbers, and short uppercase identifiers', () => {
		const src = 'const s = "a \\"b\\""; const n = 100_000; const f = 28.5; const OK = 1; const MAX = 2;';
		const html = highlightZig(src);

		expect(html).toContain('<span class="zig-string">"a \\"b\\""</span>');
		expect(html).toContain('<span class="zig-number">100_000</span>');
		expect(html).toContain('<span class="zig-number">28.5</span>');
		// 2-char uppercase ("OK") stays plain; 3+ char uppercase ("MAX") gets zig-const
		expect(html).not.toContain('<span class="zig-const">OK</span>');
		expect(html).toContain('<span class="zig-const">MAX</span>');
	});

	it('gives comments precedence over embedded keywords/strings and handles empty/trailing punctuation', () => {
		expect(highlightZig('')).toBe('\n');

		const commentHtml = highlightZig('// const x = "hello" 0x23');
		expect(commentHtml).toBe('<span class="zig-comment">// const x = "hello" 0x23</span>\n');

		const trailingHtml = highlightZig('x + );');
		expect(trailingHtml).toBe('x + );\n');
	});
});
