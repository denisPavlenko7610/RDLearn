import assert from 'node:assert/strict';
import {test} from 'node:test';
import {motions, parseMotion} from '../../src/learning/visual/motions.ts';

const last = (name, source = '') => {
    const {motion, values} = parseMotion(name, `${source}\n> Look.`);
    return motion
        .run(values)
        .at(-1)
        .facts.map(({value}) => value);
};

test('every experiment draws itself at the edges of its sliders', () => {
    for (const [name, {sliders, run}] of Object.entries(motions))
        for (const edge of [0, 1, 'value']) {
            const values = Object.fromEntries(
                sliders.map(slider => [slider.name, edge === 'value' ? slider.value : slider.range[edge]]),
            );
            const frames = run(values);
            assert.ok(frames.length > 40 && frames.length <= 301, `${name}: ${frames.length}`);
            assert.doesNotMatch(JSON.stringify([frames[0], frames.at(-1)]), /NaN|Infinity|null/, `${name} at ${edge}`);
        }
});

test('the numbers agree with the formulas of the lessons', () => {
    // A stop takes v² / (2μg) = 36 / 5.88 metres.
    assert.deepEqual(last('slide', 'speed: 6\ngrip: 0.3').slice(1), ['6.12 м', '6.12 м']);
    // Momentum stays, energy does not.
    assert.deepEqual(last('crash', 'left: 4\nright: 4\nspeed: 4\ne: 0'), ['2 м/с', '2 м/с', '16', '50%']);
    assert.deepEqual(last('crash', 'left: 4\nright: 4\nspeed: 4\ne: 1').slice(0, 2), ['0 м/с', '4 м/с']);
    // A body of half the density of water floats half under it.
    assert.equal(Math.round(parseFloat(last('float', 'density: 0.5')[0])), 50);
    assert.equal(last('float', 'density: 1.5')[0], '100%');
    // A long pendulum starts back from the other side after half of its period.
    const [, period, measured] = last('pendulum', 'long: 2.5\nangle: 5');
    assert.ok(Math.abs(parseFloat(period) - parseFloat(measured)) < 0.03, `${period} ${measured}`);
});

test('a fast bullet misses a thin wall unless its whole way is checked', () => {
    assert.equal(last('tunnel', 'speed: 60\nrate: 50')[2], 'пролетела насквозь');
    assert.equal(last('tunnel', 'speed: 80\nrate: 50')[2], 'пролетела насквозь');
    assert.equal(last('tunnel', 'speed: 60\nrate: 50\nswept: 1')[2], 'попала');
    assert.equal(last('tunnel', 'speed: 10\nrate: 50')[2], 'попала');
});

test('the wrong order of a spring gains energy, the right one keeps it', () => {
    const [naive, neat] = last('euler', 'step: 0.1');
    assert.ok(naive === 'улетела' || parseFloat(naive) > 150, naive);
    assert.ok(parseFloat(neat) > 60 && parseFloat(neat) < 160, neat);
});

test('refuses an unknown experiment, slider or value', () => {
    assert.equal(parseMotion('jump', '> Look.'), null);
    assert.equal(parseMotion('fall', 'speed: 3\n> Look.'), null);
    assert.equal(parseMotion('fall', 'air: 7\n> Look.'), null);
    assert.equal(parseMotion('fall', 'air: 1'), null);
});
