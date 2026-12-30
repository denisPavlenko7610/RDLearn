import assert from 'node:assert/strict';
import {test} from 'node:test';
import {costOf, isSolved, measure, parseCapacity} from '../../src/learning/visual/capacity.ts';

const layers = 'Servers | 1..9 | 600 | 2\nCache | 0..4 | 3000 | 1 | 80\nBase | 1..3 | 900 | 5\n';
const read = (rules, lines = layers) => parseCapacity(`Hold it.\n---\n${rules}\n---\n${lines}> Done.\n`);

test('a cache takes its share and an absent one takes nothing', () => {
    const picture = read('load 3000\nbudget 25');
    assert.deepEqual(measure(picture, [5, 0, 1])[1], {load: 3000, busy: null});
    assert.equal(measure(picture, [5, 0, 1])[2].load, 3000);
    assert.equal(measure(picture, [5, 1, 1])[2].load, 600);
    assert.equal(costOf(picture, [7, 2, 1]), 21);
    assert.equal(isSolved(picture, [7, 2, 1]), true);
});

test('an overloaded layer lets through what it managed, and a spare machine is asked for', () => {
    const picture = read('load 3000\nbudget 60\nsurvive');
    assert.equal(measure(picture, [1, 0, 1])[1].load, 600);
    assert.equal(measure(picture, [1, 0, 1], true)[0].busy, Infinity);
    assert.equal(isSolved(picture, [7, 2, 1]), false);
    assert.equal(isSolved(picture, [7, 2, 2]), true);
});

test('refuses a task that is solved at the start, one that cannot be solved and broken lines', () => {
    assert.equal(read('load 100\nbudget 60'), null);
    assert.equal(read('load 3000\nbudget 8'), null);
    assert.equal(read('load 3000'), null);
    assert.equal(read('load 3000\nbudget 25', 'Servers | 5 | 600 | 2\n'), null);
});
