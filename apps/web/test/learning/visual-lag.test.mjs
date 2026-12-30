import assert from 'node:assert/strict';
import {test} from 'node:test';
import {idleWorkers, isReached, parseLag, runMinute} from '../../src/learning/visual/lag.ts';

const rules = 'rate 120\nspeed 40\nlimit 10\nparts 1..6\nworkers 1..6\n';
const read = (more = '') => parseLag(`Read it.\n---\n${rules}${more}---\n> Done.\n`);

test('a worker without a partition reads nothing', () => {
    const picture = read();
    assert.equal(runMinute(picture, {parts: 1, workers: 3, key: 0}).line.at(-1), 80 * 60);
    assert.equal(runMinute(picture, {parts: 3, workers: 3, key: 0}).line.at(-1), 0);
    assert.equal(idleWorkers({parts: 1, workers: 3}), 2);
    assert.equal(isReached(picture, {parts: 3, workers: 3, key: 0}), true);
    assert.equal(isReached(picture, {parts: 3, workers: 4, key: 0}), false);
});

test('a hot key fills one partition whatever their number', () => {
    const picture = read('key city | 60\nkey order | 0\n');
    const {parts} = runMinute(picture, {parts: 6, workers: 6, key: 0});
    assert.equal(parts[0].waits > 2000, true);
    assert.equal(parts[1].waits, 0);
    assert.equal(isReached(picture, {parts: 6, workers: 6, key: 1}), true);
});

test('a burst is read later when there is spare speed', () => {
    const picture = read('burst 2\n');
    const {line} = runMinute(picture, {parts: 5, workers: 5, key: 0});
    assert.equal(Math.max(...line), 800);
    assert.equal(line.at(-1), 0);
});

test('refuses a task that is solved at the start or cannot be solved', () => {
    assert.equal(parseLag('Read.\n---\nrate 30\nspeed 40\nlimit 0\nparts 1..2\nworkers 1..2\n---\n> Done.'), null);
    assert.equal(parseLag('Read.\n---\nrate 130\nspeed 40\nlimit 0\nparts 1..2\nworkers 1..2\n---\n> Done.'), null);
    assert.equal(parseLag('Read.\n---\nrate 130\n---\n> Done.'), null);
});
