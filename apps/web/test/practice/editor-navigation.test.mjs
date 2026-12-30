import assert from 'node:assert/strict';
import {test} from 'node:test';
import {EditorState} from '@codemirror/state';
import {revealDiagnostic} from '../../src/practice/editor/editor-navigation.ts';

/** The part of the editor view that needs no page. */
function createEditor(doc) {
    const editor = {
        state: EditorState.create({doc}),
        focused: false,
        dispatch: spec => void (editor.state = editor.state.update(spec).state),
        focus: () => void (editor.focused = true),
    };
    return editor;
}

test('puts the cursor where the message points and focuses the editor', () => {
    const editor = createEditor('int a;\nint b = ;\n');
    revealDiagnostic(editor, {line: 2, column: 9});
    assert.equal(editor.state.selection.main.head, 'int a;\nint b = '.length);
    assert.equal(editor.focused, true);
});

test('keeps the cursor inside the text when the code is already shorter', () => {
    const editor = createEditor('ab\ncd');
    for (const [place, expected] of [
        [{line: 40, column: 80}, 5],
        [{line: 1, column: 80}, 2],
        [{line: 0, column: 0}, 0],
    ]) {
        revealDiagnostic(editor, place);
        assert.equal(editor.state.selection.main.head, expected);
    }
});
