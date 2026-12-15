import { expect, test } from 'bun:test';
import { EditorState, EditorSelection, type Transaction } from '@codemirror/state';
import { indentUnit, getIndentation } from '@codemirror/language';
import { indentMore, indentLess } from '@codemirror/commands';
import { zig } from './zig';

test('Tab indents both selected declarations and Shift+Tab restores them', () => {
	const doc = 'pub const TEMP_WARN_C: f32 = 28.0;\npub const LUX_DARK_THRESHOLD: f32 = 80.0;';
	let state = EditorState.create({ doc, selection: EditorSelection.single(0, doc.length),
		extensions: [zig, indentUnit.of('    ')] });
	const target = {
		get state() { return state; },
		dispatch: (tr: Transaction) => { state = tr.state; }
	};
	expect(indentMore(target)).toBe(true);
	expect(state.doc.toString()).toBe('    ' + doc.replace('\n', '\n    '));
	expect(indentLess(target)).toBe(true);
	expect(state.doc.toString()).toBe(doc);
});

test('Zig indentation ignores braces inside strings and comments', () => {
	const doc = 'pub fn main() void {\n    const s = "}"; // }\n\n}';
	const state = EditorState.create({ doc, extensions: [zig, indentUnit.of('    ')] });
	expect(getIndentation(state, state.doc.line(3).from)).toBe(4);
	expect(getIndentation(state, state.doc.line(4).from)).toBe(0);
});
