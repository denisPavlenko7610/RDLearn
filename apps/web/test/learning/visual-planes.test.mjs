import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parsePlane, planes, snap} from '../../src/learning/visual/planes.ts';

const facts = (name, source) => {
    const {plane, points, values} = parsePlane(name, source);
    return plane.draw(points, values).facts.map(({value}) => value);
};

test('counts again what the learner moves', () => {
    assert.deepEqual(facts('distance', 'A: 0, 0\nB: -3, 4\n> Five.').slice(1), ['25', '5']);
    assert.deepEqual(facts('axis', 'A: 3, 0\nB: -4, 0\n> Left.').slice(0, 2), ['−7', '7']);
    assert.deepEqual(facts('normalize', 'v: 0, 0\n> Nothing.')[0], '0');
    assert.deepEqual(facts('lerp', 'A: 0, 0\nB: 4, 2\nt: 0.5\n> Half.'), ['2', '1', '50%']);
    assert.equal(facts('step', 'A: 0, 0\nB: 1, 0\nstep: 3\n> Close.')[0], '1');
});

test('every picture draws itself with its own points and at the edges of its sliders', () => {
    for (const [name, plane] of Object.entries(planes)) {
        const points = Object.fromEntries(plane.points.map(point => [point.name, point.at]));
        const sliders = plane.sliders ?? [];
        for (const edge of ['value', 'min', 'max']) {
            const values = Object.fromEntries(sliders.map(item => [item.name, item[edge]]));
            const {shapes, facts} = plane.draw(points, values);
            assert.ok(shapes.length && facts.length, name);
            assert.doesNotMatch(JSON.stringify({shapes, facts}), /NaN|Infinity|null/, `${name} at ${edge}`);
        }
        const zero = Object.fromEntries(plane.points.map(point => [point.name, {x: 0, y: 0}]));
        const values = Object.fromEntries(sliders.map(item => [item.name, item.value]));
        assert.doesNotMatch(JSON.stringify(plane.draw(zero, values)), /NaN|Infinity|null/, `${name} at zero`);
    }
});

test('keeps points on the grid and refuses unknown names and values', () => {
    assert.deepEqual(snap({x: 1.3, y: -9}), {x: 1.5, y: -4});
    assert.deepEqual(snap({x: 1.3, y: 2}, true), {x: 1.5, y: 0});
    assert.equal(parsePlane('unknown', '> Text.'), null);
    assert.equal(parsePlane('distance', 'A: 0, 0'), null);
    assert.equal(parsePlane('distance', 'C: 0, 0\n> Text.'), null);
    assert.equal(parsePlane('distance', 'A: 0.3, 0\n> Text.'), null);
    assert.equal(parsePlane('lerp', 't: 2\n> Text.'), null);
});
