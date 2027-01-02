import {test} from 'node:test';
import assert from 'node:assert/strict';
import {marketMetrics, vacancyScores} from '../src/learning/catalog/demand-scores.ts';
import snapshot from '../public/job-demand.json' with {type: 'json'};

test('every direction displays three measured examples in descending order', () => {
    const metrics = marketMetrics(snapshot);
    for (const [id, metric] of metrics) {
        const examples = metric.frameworks;
        assert.equal(new Set(examples.map(item => item.name)).size, 3, id);
        const source = metric.showFrameworks ? snapshot.directions['frontend-developer'] : snapshot.directions[id];
        const counts = source.searches
            .filter(item => !metric.showFrameworks || item.filter.technology)
            .map(item => item.count)
            .sort((a, b) => b - a);
        assert.deepEqual(examples.map(item => item.count), counts.slice(0, 3), id);
        assert.equal(metric.count, snapshot.directions[id].count);
    }
});

test('vacancy ratings compare counts within a snapshot and distinguish zero from missing', () => {
    const directions = {a: {count: 20}, b: {count: 5}, c: {count: 0}, d: null};
    assert.deepEqual(
        [...vacancyScores({directions})],
        [
            ['a', 6],
            ['b', 3],
            ['c', 0],
        ],
    );
    assert.equal(vacancyScores({directions: {c: directions.c}}).get('c'), 0);
    assert.equal(vacancyScores().size, 0);
});

test('vacancy scores round to the nearest half star with ties rounded up', () => {
    const directions = {leader: {count: 576}, below: {count: 80}, tie: {count: 81}, above: {count: 82}};
    assert.deepEqual([...vacancyScores({directions}).values()], [6, 2, 2.5, 2.5]);
});

test('six stars for leaders, half a star for a single opening among a hundred, zero for none', () => {
    const metrics = marketMetrics({
        directions: {a: {count: 100}, b: {count: 100}, c: {count: 50}, d: {count: 1}, e: {count: 0}, f: null},
    });
    assert.deepEqual(
        [...metrics.values()].map(m => m.stars),
        [6, 6, 4, 0.5, 0],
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

test('frontend and JavaScript share all-role technology figures without adding them to either total', () => {
    const searches = [
        {filter: {role: 'Frontend'}, count: 50},
        {filter: {query: 'React Developer'}, count: 12},
        {filter: {technology: 'React.js'}, count: 120, url: 'https://alion.io/jobs/react-js'},
        {filter: {technology: 'Angular'}, count: 0, url: 'https://alion.io/jobs/angular'},
        {filter: {technology: 'Vue.js'}, count: null},
    ];
    const metrics = marketMetrics({
        directions: {
            'frontend-developer': {...searches[0], searches},
            'fullstack-javascript': {filter: {technology: 'JavaScript'}, count: 100},
            'java-developer': {filter: {technology: 'Java'}, count: 30},
        },
    });
    const front = metrics.get('frontend-developer');
    assert.equal(front.count, 50);
    assert.equal(front.stars, 4);
    assert.deepEqual(
        front.frameworks.map(item => item.count),
        [120, 0],
    );
    assert.deepEqual(metrics.get('fullstack-javascript').frameworks, front.frameworks);
    assert.equal(metrics.get('fullstack-javascript').count, 100);
    assert.deepEqual(metrics.get('java-developer').frameworks, []);
});
