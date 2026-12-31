import {test} from 'node:test';
import assert from 'node:assert/strict';
import {vacancyScores} from '../src/learning/catalog/demand-scores.ts';

test('vacancy ratings compare counts within a snapshot and distinguish zero from missing', () => {
    const directions = {a: {count: 20}, b: {count: 5}, c: {count: 0}, d: null};
    assert.deepEqual(
        [...vacancyScores({directions})],
        [
            ['a', 10],
            ['b', 2.5],
            ['c', 0],
        ],
    );
    assert.equal(vacancyScores({directions: {c: directions.c}}).get('c'), 0);
    assert.equal(vacancyScores().size, 0);
});
