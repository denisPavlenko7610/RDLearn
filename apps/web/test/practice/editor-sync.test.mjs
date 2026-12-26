import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createEditorSync} from '../../src/practice/editor/editor-sync.ts';

test('ignores typed text that returns late, even when React skips some of it', () => {
    const sync = createEditorSync();
    for (const value of ['a', 'ab', 'abc']) sync.typed(value);
    assert.equal(sync.isExternal('ab'), false);
    assert.equal(sync.isExternal('abc'), false);
});

test('applies text that was changed outside the editor', () => {
    const sync = createEditorSync();
    assert.equal(sync.isExternal('saved draft'), true);
    sync.typed('typed');
    assert.equal(sync.isExternal('starter code'), true);
    assert.equal(sync.isExternal('typed'), true);
});

test('text that already returned once is external the next time', () => {
    const sync = createEditorSync();
    sync.typed('starter');
    sync.typed('edited');
    assert.equal(sync.isExternal('edited'), false);
    assert.equal(sync.isExternal('starter'), true);
});
