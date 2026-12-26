import assert from 'node:assert/strict';
import {test} from 'node:test';
import {maxEditorSourceLength, shouldRejectEditorValue} from '../../src/practice/editor/editor-limits.ts';

test('enforces the source limit in UTF-16 units and allows an oversized draft to be shortened', () => {
    assert.equal(maxEditorSourceLength, 32_000);
    assert.equal(shouldRejectEditorValue('x'.repeat(32_000), 'x'.repeat(31_999)), false);
    assert.equal(shouldRejectEditorValue(`${'x'.repeat(31_998)}😀`, 'x'.repeat(31_999)), false);
    assert.equal(shouldRejectEditorValue(`${'x'.repeat(31_999)}😀`, 'x'.repeat(32_000)), true);
    assert.equal(shouldRejectEditorValue('x'.repeat(32_000), 'x'.repeat(32_001)), false);
});
