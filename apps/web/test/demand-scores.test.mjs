import {test} from 'node:test';
import assert from 'node:assert/strict';
import {marketMetrics, vacancyScores} from '../src/learning/catalog/demand-scores.ts';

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

test('ranks use all openings, ties share a place and shorter durations rank higher only with enough observations', () => {
    const metrics = marketMetrics({
        directions: {
            a: {count: 11, medianDays: 10, closed: 30},
            b: {count: 11, medianDays: 20, closed: 50},
            c: {count: 5, medianDays: 1, closed: 29},
            d: null,
        },
    });
    assert.deepEqual(
        [...metrics.values()].map(m => [m.rank, m.total, m.competition]),
        [
            [1, 3, 1],
            [1, 3, 0],
            [3, 3, undefined],
        ],
    );
    assert.equal(metrics.get('c').days, undefined);
});

test('recent confirmed applications override closing times without mixing samples', () => {
    const snapshot = {
        directions: {a: {count: 100, medianDays: 50, closed: 90}, b: {count: 30, medianDays: 5, closed: 31}},
        competition: {
            end: new Date().toISOString(),
            directions: {a: {vacancies: 40, applications: 200}, b: {vacancies: 30, applications: 0}},
        },
    };
    assert.equal(marketMetrics(snapshot).get('a').ratio, 5);
    assert.equal(marketMetrics(snapshot).get('a').competition, 1);
    snapshot.competition.end = '2001-01-01';
    assert.equal(marketMetrics(snapshot).get('a').competition, 0);
});
