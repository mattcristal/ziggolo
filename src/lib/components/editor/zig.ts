import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { TOKEN_RE, zigToken } from '../../utils/zigHighlight';

const tokenTable = {
	comment: tags.lineComment, string: tags.string, builtin: tags.standard(tags.variableName),
	number: tags.number, keyword: tags.keyword, type: tags.typeName, const: tags.constant(tags.variableName)
};
const token = new RegExp(TOKEN_RE.source, 'y');
export const zig = StreamLanguage.define({
	name: 'zig',
	tokenTable,
	startState: () => ({ depth: 0 }),
	token(stream, state) {
		if (stream.eatSpace()) return null;
		token.lastIndex = stream.pos;
		const match = token.exec(stream.string);
		if (match) {
			stream.pos = token.lastIndex;
			return zigToken(match[0]);
		}
		const char = stream.next();
		if (char === '{') state.depth++;
		if (char === '}') state.depth = Math.max(0, state.depth - 1);
		return null;
	},
	indent(state, text, context) {
		return Math.max(0, state.depth - Number(text.startsWith('}'))) * context.unit;
	},
	languageData: { commentTokens: { line: '//' } }
});
export const colors = syntaxHighlighting(HighlightStyle.define(
	Object.entries(tokenTable).map(([name, tag]) => ({ tag, class: 'zig-' + name }))
));
