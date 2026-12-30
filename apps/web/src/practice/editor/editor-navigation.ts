import {EditorView} from '@codemirror/view';

export type DiagnosticPosition = {line: number; column: number};

/** Puts the cursor where the message points. The code may have changed since, so the place is kept inside the text. */
export function revealDiagnostic(editor: EditorView, {line, column}: DiagnosticPosition): void {
    const {doc} = editor.state;
    const {from, to} = doc.line(Math.min(Math.max(line, 1), doc.lines));
    const anchor = Math.min(from + Math.max(column, 1) - 1, to);
    editor.dispatch({selection: {anchor}, effects: EditorView.scrollIntoView(anchor, {y: 'center'})});
    editor.focus();
}
