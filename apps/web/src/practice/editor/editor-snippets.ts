import {snippet} from '@codemirror/autocomplete';
import type {EditorView} from '@codemirror/view';
import {maxEditorSourceLength} from './editor-limits.ts';
import {placeSnippet, toEditorTemplate} from './snippets.ts';

/** Inserts a block at the cursor as one undo step; Tab then moves through its places. */
export function insertSnippet(
    editor: EditorView,
    code: string,
    position: number = editor.state.selection.main.head,
): boolean {
    const {doc} = editor.state;
    const line = doc.lineAt(position);
    const {template, atLineEnd} = placeSnippet(
        code,
        line.text.slice(0, position - line.from),
        line.text.slice(position - line.from),
    );
    // The template is a little longer than the inserted text, which is close enough for this limit.
    if (doc.length + template.length > maxEditorSourceLength) return false;

    const place = atLineEnd ? line.to : position;
    snippet(toEditorTemplate(template))(editor, null, place, place);
    editor.focus();
    return true;
}
