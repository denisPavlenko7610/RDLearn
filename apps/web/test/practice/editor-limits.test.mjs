import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isTooLong, maxEditorSourceLength} from '../../src/practice/editor/editor-limits.ts';

test('stops at the source limit and allows an oversized draft to be shortened', () => {
    assert.equal(maxEditorSourceLength, 32_000);
    assert.equal(isTooLong(32_000, 31_999), false);
    assert.equal(isTooLong(32_001, 32_000), true);
    assert.equal(isTooLong(32_002, 32_002), false);
    assert.equal(isTooLong(32_001, 32_002), false);
});
