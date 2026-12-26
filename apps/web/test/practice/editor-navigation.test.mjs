import assert from 'node:assert/strict';
import {test} from 'node:test';
import {revealDiagnostic} from '../../src/practice/editor/editor-navigation.ts';

test('reveals a validated diagnostic position and focuses the editor', () => {
    const calls = [];
    const position = {lineNumber: 4, column: 8};
    const editor = {
        getModel: () => ({
            validatePosition: value => {
                calls.push(['validate', value]);
                return position;
            },
        }),
        revealPositionInCenter: value => calls.push(['reveal', value]),
        setPosition: value => calls.push(['position', value]),
        focus: () => calls.push(['focus']),
    };

    assert.equal(revealDiagnostic(editor, {line: 40, column: 80}), true);
    assert.deepEqual(calls, [
        ['validate', {lineNumber: 40, column: 80}],
        ['reveal', position],
        ['position', position],
        ['focus'],
    ]);
});

test('does not navigate when the editor has no model', () => {
    const calls = [];
    const editor = {
        getModel: () => null,
        revealPositionInCenter: value => calls.push(['reveal', value]),
        setPosition: value => calls.push(['position', value]),
        focus: () => calls.push(['focus']),
    };

    assert.equal(revealDiagnostic(editor, {line: 1, column: 1}), false);
    assert.deepEqual(calls, []);
});
