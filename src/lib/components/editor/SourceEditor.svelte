<script lang="ts">
	import { onMount } from 'svelte';
	import { Compartment, EditorSelection, EditorState, StateEffect, StateField, type Extension } from '@codemirror/state';
	import { EditorView, Decoration, type DecorationSet, keymap, lineNumbers, highlightActiveLine,
		highlightActiveLineGutter, drawSelection } from '@codemirror/view';
	import { simplifySelection, temporarilySetTabFocusMode, defaultKeymap, history, historyKeymap, indentWithTab, undo, redo, undoDepth, redoDepth } from '@codemirror/commands';
	import { bracketMatching, indentUnit } from '@codemirror/language';
	import { searchKeymap, openSearchPanel, search } from '@codemirror/search';
	import { setDiagnostics } from '@codemirror/lint';
	import { colors, zig } from './zig';
	import type { FirmwareIssue, Setting, SourceRange } from '../../sim/firmwareParser';

	let { value, settings = [], initial, issue, fontSize, onedit, online, onrun, onhistory, operation, followOperation = true, label = 'Recorded MicroZig source' }: {
		value: string;
		initial?: SourceRange;
		settings?: Setting[];
		operation?: SourceRange;
		followOperation?: boolean;
		label?: string;
		issue?: FirmwareIssue;
		fontSize: number;
		onedit?: (code: string) => void;
		online?: (line: number) => void;
		onrun?: () => void;
		onhistory?: (undo: boolean, redo: boolean) => void;
	} = $props();

	let parent: HTMLDivElement;
	let view = $state.raw<EditorView>();
	const mark = StateEffect.define<DecorationSet>();
	const ranges = StateField.define<DecorationSet>({
		create: () => Decoration.none,
		update(set, tr) {
			return tr.effects.find(e => e.is(mark))?.value ?? set.map(tr.changes);
		},
		provide: field => EditorView.decorations.from(field)
	});
	const run = () => { onrun?.(); return true; };
	onMount(() => {
		const wrapping = new Compartment();
		const replay = !!operation;
		let narrow = parent.clientWidth < 520;
		const wrap = () => replay || narrow ? EditorView.lineWrapping : [];
		const extensions: Extension[] = [
			wrapping.of(wrap()),
			zig, colors, lineNumbers(), replay ? [
				EditorView.domEventHandlers({
					click(event, view) {
						const pos = view.posAtCoords({ x: event.clientX, y: event.clientY });
						if (pos != null) online?.(view.state.doc.lineAt(pos).number);
					}
				}),
				EditorState.readOnly.of(true), EditorView.editable.of(false),
				EditorView.contentAttributes.of({ 'aria-label': label, tabindex: '0' }), ranges
			] : [
				highlightActiveLine(), highlightActiveLineGutter(),
				EditorState.tabSize.of(4), indentUnit.of('    '), bracketMatching(), history(), drawSelection(),
				search({ top: true }), ranges,
				EditorView.contentAttributes.of({ 'aria-label': 'MicroZig source code', 'aria-describedby': 'editor-keys',
					tabindex: '0', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' }),
				keymap.of([{ key: 'Mod-Enter', run }, { key: 'Mod-s', run }, indentWithTab,
					...searchKeymap, ...historyKeymap,
					{ key: 'Escape', run: view => { simplifySelection(view); return temporarilySetTabFocusMode(view); } },
					...defaultKeymap]),
				EditorView.updateListener.of(update => {
					if (update.docChanged) onedit?.(update.state.doc.toString());
					if (update.docChanged || update.selectionSet) {
						online?.(update.state.doc.lineAt(update.state.selection.main.head).number);
						onhistory?.(undoDepth(update.state) > 0, redoDepth(update.state) > 0);
					}
				})
			]
		];
		const editor = new EditorView({ parent, doc: value, extensions });
		view = editor;
		onhistory?.(false, false);
		if (initial) select(initial, false);
		const observer = new ResizeObserver(([entry]) => {
			const width = entry.contentRect.width;
			if (operation && width) {
				if (!followOperation) return;
				editor.dispatch({ effects: EditorView.scrollIntoView(operation.from, { y: 'center' }) });
				return;
			}
			if (!width || narrow === (width < 520)) return;
			narrow = width < 520;
			editor.dispatch({ effects: wrapping.reconfigure(wrap()) });
		});
		observer.observe(parent);
		return () => {
			observer.disconnect();
			editor.destroy();
		};
	});

	$effect(() => {
		if (!view) return;
		if (operation) {
			const { from, to } = operation;
			const line = Decoration.line({ class: 'cm-operation' }).range(view.state.doc.lineAt(from).from);
			const highlight = mark.of(Decoration.set([line]));
			view.dispatch({ effects: followOperation
				? [highlight, EditorView.scrollIntoView(EditorSelection.range(from, to), { y: 'center' })]
				: highlight });
			return;
		}
		const marks = settings.filter(s => s.to > s.from).map(s =>
			Decoration.mark({ class: 'cm-setting' }).range(s.from, s.to));
		view.dispatch({ effects: mark.of(Decoration.set(marks, true)) });
		view.dispatch(setDiagnostics(view.state, issue ? [{
			from: issue.from, to: issue.to, message: issue.message, severity: 'error'
		}] : []));
	});

	export function command(action: 'undo' | 'redo' | 'search') {
		if (!view) return;
		view.focus();
		({ undo, redo, search: openSearchPanel })[action](view);
	}

	export function select(range: SourceRange, focus = true) {
		if (!view) return;
		view.dispatch({ selection: { anchor: range.from, head: range.to },
			effects: EditorView.scrollIntoView(range.from, { y: 'center', x: 'nearest' }) });
		if (focus) view.focus();
	}

	export function change(from: number, to: number, insert: string) {
		if (!view) return;
		view.dispatch({ changes: { from, to, insert }, selection: { anchor: from, head: from + insert.length },
			scrollIntoView: true, userEvent: 'input' });
	}
</script>

<div class="surface" style:font-size={fontSize + 'px'} bind:this={parent}></div>
{#if !operation}<span id="editor-keys" class="sr-only">Tab indents. Escape then Tab leaves the editor. Control or Command and Enter runs the program.</span>{/if}

<style>
	.surface {
		height: 100%;
		min-width: 0;
		--keyword: #7834ad; --type: #036492; --const: #98410c; --number: #b12249;
		--string: #067459; --comment: #546478;
	}
	:global(.dark) .surface {
		background: #0e1626;
		--keyword: #d3a5ff; --type: #77d3ff; --const: #ffd48b; --number: #ff91a2;
		--string: #65e9c2; --comment: #9cacc4;
	}
	.surface :global(.cm-editor) { height: 100%; }
	.surface :global(.cm-editor.cm-focused) { outline: 2px solid #e78a26; outline-offset: -2px; }
	.surface :global(.cm-scroller) { font-family: var(--font-mono); line-height: 1.65; }
	.surface :global(.cm-gutters) { background: var(--muted); color: var(--muted-foreground); border-color: var(--border); }
	.surface :global(.cm-content) { padding: .75rem 0; caret-color: var(--foreground); }
	.surface :global(.cm-line) { padding-inline: .8rem; }
	.surface :global(.cm-cursor) { border-color: var(--foreground); }
	.surface :global(.cm-activeLine), .surface :global(.cm-activeLineGutter) { background: #e9932019; }
	.surface :global(.cm-editor .cm-selectionBackground) { background: #e99e3759 !important; }
	.surface :global(.cm-operation) { background: #f59e0b35; box-shadow: inset 4px 0 #f97316; }
	.surface :global(.cm-setting) { background: #f59e0b26; border-bottom: 1px solid #d97706; cursor: text; }
	.surface :global(.cm-panels), .surface :global(.cm-tooltip) { background: var(--popover); color: var(--popover-foreground); border-color: var(--border); }
	.surface :global(.cm-panel input), .surface :global(.cm-panel button) { color: inherit; background: var(--background); }
	.surface :global(.cm-searchMatch) { background: #308cdd50; }
	.surface :global(.zig-keyword) { color: var(--keyword); }
	.surface :global(.zig-type) { color: var(--type); }
	.surface :global(.zig-builtin), .surface :global(.zig-const) { color: var(--const); }
	.surface :global(.zig-number) { color: var(--number); }
	.surface :global(.zig-string) { color: var(--string); }
	.surface :global(.zig-comment) { color: var(--comment); font-style: italic; }
</style>
