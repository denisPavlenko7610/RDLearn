import assert from 'node:assert/strict';
import {test} from 'node:test';
import {applyLook, looks, readLook, saveLook} from '../src/look.ts';
import {messages} from '../src/locales/index.ts';

function createStorage(initial = {}) {
    const values = new Map(Object.entries(initial));
    return {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
    };
}

test('look defaults to anime for new visitors and damaged values', () => {
    assert.equal(readLook(createStorage()), 'anime');
    assert.equal(readLook(createStorage({'rdlearn.look': 'unknown'})), 'anime');
});

test('every look has a label and is restored on the next page load', () => {
    for (const look of looks) {
        const storage = createStorage();
        saveLook(look, storage);
        assert.equal(readLook(storage), look);
        assert.ok(messages.settings.looks[look]);
    }
});

test('look continues to apply when storage is unavailable', () => {
    const storage = {
        getItem() {
            throw new Error('Storage unavailable');
        },
        setItem() {
            throw new Error('Storage unavailable');
        },
    };
    const root = {dataset: {}};

    assert.equal(readLook(storage), 'anime');
    assert.doesNotThrow(() => saveLook('classic', storage));
    applyLook('classic', root);
    assert.equal(root.dataset.look, 'classic');
});
