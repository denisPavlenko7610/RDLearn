import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readEditorFontSize, saveEditorFontSize} from '../../src/practice/editor/editor-font-size.ts';

function createStorage(initialValue = null) {
    let value = initialValue;
    return {
        getItem() {
            return value;
        },
        setItem(_key, nextValue) {
            value = nextValue;
        },
    };
}

test('reads the default and supported saved font sizes', () => {
    assert.equal(readEditorFontSize(createStorage()), 14);
    assert.equal(readEditorFontSize(createStorage('18')), 18);
});

test('falls back to the default for invalid values and unavailable storage', () => {
    assert.equal(readEditorFontSize(createStorage('100')), 14);
    assert.equal(readEditorFontSize(createStorage('large')), 14);
    assert.equal(readEditorFontSize(undefined), 14);
});

test('saves supported font sizes and ignores unsupported values', () => {
    const storage = createStorage();
    saveEditorFontSize(16, storage);
    assert.equal(readEditorFontSize(storage), 16);

    saveEditorFontSize(100, storage);
    assert.equal(readEditorFontSize(storage), 16);
});