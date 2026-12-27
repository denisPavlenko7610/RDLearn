import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fitCardText, moduleCardHeight, moduleCardWidth} from '../../src/practice/module-completion-card.ts';

const measure = value => Array.from(value).length * 12;

test('keeps a short name unchanged and truncates a long name within the card width', () => {
    assert.equal(fitCardText('Мира', 120, measure), 'Мира');

    const fitted = fitCardText('ОченьДлинноеИмяБезПробелов'.repeat(10), 120, measure);

    assert.ok(measure(fitted) <= 120);
    assert.ok(fitted.endsWith('…'));
});

test('uses a landscape PNG size suitable for sharing', () => {
    assert.equal(moduleCardWidth, 1200);
    assert.equal(moduleCardHeight, 675);
});
