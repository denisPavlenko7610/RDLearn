import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {applyLook, looks, readLook, saveLook} from '../../src/appearance/look.ts';
import {neonOptions, neonSettings, parseNeon, readNeon, saveNeon} from '../../src/appearance/neon.ts';
import {messages} from '../../src/locales/index.ts';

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

test('neon is a fourth look that survives a reload', () => {
    const storage = createStorage();
    saveLook('neon', storage);
    assert.equal(looks.length, 4);
    assert.equal(readLook(storage), 'neon');
});

test('neon files are requested only by neon styles', () => {
    const css = readFileSync(new URL('../../src/appearance/look.css', import.meta.url), 'utf8');
    const rules = css.split(/\n(?=\S)/);
    for (const rule of rules.filter(rule => /neon-\w+\.webp/.test(rule))) {
        assert.ok(rule.startsWith(":root[data-look='neon']"), rule.slice(0, 80));
    }
    // A font face is downloaded only when a matching rule uses the family.
    assert.equal(css.match(/'Tektur', /g).length, 1);
});

test('neon text colors reach AA contrast in both themes', () => {
    const css = readFileSync(new URL('../../src/appearance/look.css', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
    const luminance = hex => {
        const [r, g, b] = [1, 3, 5].map(i => {
            const c = parseInt(hex.slice(i, i + 2), 16) / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a, b) => {
        const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
        return (high + 0.05) / (low + 0.05);
    };
    const selectors = css.match(/^:root\[data-look='neon'\](\[[^\]]+\])* \{/gm);
    // Dark, soft light and white light for each of the six colors.
    assert.equal(selectors.length, 3 * neonOptions.color.length);
    for (const selector of selectors) {
        const block = css.slice(css.indexOf(selector)).split('\n}')[0];
        // Palettes inherit the text on the accent from the midnight block of their theme.
        const onAccent = theme => (theme.includes('light') ? '#fbf9ff' : '#042226');
        const color = name => new RegExp(`--look-${name}: (#[0-9a-f]{6})`).exec(block)?.[1] ?? onAccent(selector);
        for (const surface of ['surface', 'surface-2', 'surface-3']) {
            for (const text of ['text', 'text-2', 'text-3', 'accent-text']) {
                assert.ok(contrast(color(text), color(surface)) >= 4.5, `${selector} ${text} on ${surface}`);
            }
        }
        assert.ok(contrast(color('accent-text'), color('accent-soft')) >= 4.5);
        assert.ok(contrast(color('on-accent'), color('accent')) >= 4.5);
        assert.ok(contrast(color('on-accent'), color('accent-hover')) >= 4.5);
        // Borders of controls need 3:1.
        assert.ok(contrast(color('control'), color('surface')) >= 3);
    }
});

test('neon choices fall back to the default and survive a reload', () => {
    assert.equal(parseNeon('color', 'unknown'), 'midnight');
    for (const setting of neonSettings) {
        for (const value of neonOptions[setting]) {
            const storage = createStorage();
            saveNeon(setting, value, storage);
            assert.equal(readNeon(setting, storage), value);
            assert.ok(messages.settings.neon[setting].options[value]);
        }
    }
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
