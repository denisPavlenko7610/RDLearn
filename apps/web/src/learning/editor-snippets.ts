import type * as monaco from 'monaco-editor/editor/editor.api.js';
import {maxEditorSourceLength} from './editor-limits.ts';
import {placeSnippet} from './snippets.ts';

/** The part of Monaco's snippet controller used here; its public types do not describe it. */
interface SnippetController extends monaco.editor.IEditorContribution {
    insert(template: string): void;
}

/** Inserts a block at the cursor as one undo step; Tab then moves through its places. */
export function insertSnippet(
    editor: monaco.editor.IStandaloneCodeEditor,
    code: string,
    position: monaco.IPosition | null = editor.getPosition(),
): boolean {
    const model = editor.getModel();
    const controller = editor.getContribution<SnippetController>('snippetController2');
    if (!model || !controller || !position) return false;

    const line = model.getLineContent(position.lineNumber);
    const {template, atLineEnd} = placeSnippet(
        code,
        line.slice(0, position.column - 1),
        line.slice(position.column - 1),
    );
    // The template is a little longer than the inserted text, which is close enough for this limit.
    if (model.getValueLength() + template.length > maxEditorSourceLength) return false;

    editor.setPosition(atLineEnd ? {...position, column: line.length + 1} : position);
    editor.focus();
    controller.insert(template);
    return true;
}
