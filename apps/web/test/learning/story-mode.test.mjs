import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readStoryEnabled, saveStoryEnabled} from '../../src/learning/story/story-mode.ts';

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

test('story mode is enabled by default and invalid values fall back to enabled', () => {
    assert.equal(readStoryEnabled(createStorage()), true);
    assert.equal(readStoryEnabled(createStorage('invalid')), true);
});

test('persists the selected story mode', () => {
    const storage = createStorage();

    saveStoryEnabled(false, storage);
    assert.equal(readStoryEnabled(storage), false);

    saveStoryEnabled(true, storage);
    assert.equal(readStoryEnabled(storage), true);
});

test('storage failures keep story mode usable with the default enabled state', () => {
    const storage = {
        getItem() {
            throw new Error('storage is unavailable');
        },
        setItem() {
            throw new Error('storage is unavailable');
        },
    };

    assert.equal(readStoryEnabled(storage), true);
    assert.doesNotThrow(() => saveStoryEnabled(false, storage));
});
