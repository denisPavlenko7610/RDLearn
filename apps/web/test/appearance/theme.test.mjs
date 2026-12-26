import assert from 'node:assert/strict';
import {test} from 'node:test';
import {applyTheme, readTheme, saveTheme, toggleTheme} from '../../src/appearance/theme.ts';

function createStorage(initial = {}) {
    const values = new Map(Object.entries(initial));
    return {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
        values,
    };
}

test('theme defaults to dark and restores a saved valid choice', () => {
    assert.equal(readTheme(createStorage()), 'dark');
    assert.equal(readTheme(createStorage({'rdlearn.theme': 'light'})), 'light');
    assert.equal(readTheme(createStorage({'rdlearn.theme': 'unknown'})), 'dark');
});

test('theme selection toggles and persists for the next page load', () => {
    const storage = createStorage();
    const nextTheme = toggleTheme(readTheme(storage));

    saveTheme(nextTheme, storage);

    assert.equal(nextTheme, 'light');
    assert.equal(readTheme(storage), 'light');
    assert.equal(toggleTheme('light'), 'dark');
});

test('theme continues to apply when storage is unavailable', () => {
    const storage = {
        getItem() {
            throw new Error('Storage unavailable');
        },
        setItem() {
            throw new Error('Storage unavailable');
        },
    };
    const root = {dataset: {}};

    assert.equal(readTheme(storage), 'dark');
    assert.doesNotThrow(() => saveTheme('light', storage));
    applyTheme('light', root);
    assert.equal(root.dataset.theme, 'light');
});
