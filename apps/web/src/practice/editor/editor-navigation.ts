import type * as monaco from 'monaco-editor/editor/editor.api.js';

export type DiagnosticPosition = {line: number; column: number};

export function revealDiagnostic(editor: monaco.editor.IStandaloneCodeEditor, diagnostic: DiagnosticPosition): boolean {
    const model = editor.getModel();
    if (!model) return false;

    const position = model.validatePosition({lineNumber: diagnostic.line, column: diagnostic.column});
    editor.revealPositionInCenter(position);
    editor.setPosition(position);
    editor.focus();
    return true;
}
