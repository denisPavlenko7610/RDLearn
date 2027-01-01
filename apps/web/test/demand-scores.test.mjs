import {test} from 'node:test';
import assert from 'node:assert/strict';
import {marketMetrics, vacancyScores} from '../src/learning/catalog/demand-scores.ts';

test('vacancy ratings compare counts within a snapshot and distinguish zero from missing', () => {
    const directions = {a: {count: 20}, b: {count: 5}, c: {count: 0}, d: null};
    assert.deepEqual(
        [...vacancyScores({directions})],
        [
            ['a', 6],
            ['b', 2],
            ['c', 0],
        ],
    );
    assert.equal(vacancyScores({directions: {c: directions.c}}).get('c'), 0);
    assert.equal(vacancyScores().size, 0);
});

test('six stars for leaders, rounded up for any openings, zero for none', () => {
    const metrics = marketMetrics({
        directions: {a: {count: 100}, b: {count: 100}, c: {count: 50}, d: {count: 1}, e: {count: 0}, f: null},
    });
    assert.deepEqual(
        [...metrics.values()].map(m => m.stars),
        [6, 6, 3, 1, 0],
    );
    assert.deepEqual(
        [...metrics.values()].map(m => m.rank),
        [1, 1, 3, 4, 5],
    );
    assert.equal(metrics.get('c').count, 50);
});

test('a technology total keeps its own Alion date on the catalog card', () => {
    const row = {count: 42, filter: {technology: 'Java'}, date: '2026-12-31'};
    const metric = marketMetrics({date: '2027-01-01', directions: {java: row}}).get('java');
    assert.equal(metric.date, row.date);
    assert.equal(metric.technology, 'Java');
    assert.equal(metric.count, 42);
});
