import assert from 'node:assert/strict';
import {test} from 'node:test';
import {layoutDiagram, parseDiagram} from '../../src/learning/visual/diagram.ts';
import {readCode} from '../../src/learning/visual/frames.ts';
import {algorithms, parseSteps, readInput} from '../../src/learning/visual/registry.ts';

const samples = {
    data: '5 1 4 2',
    second: '3 6',
    target: '5',
    size: '3',
    text: '(a[b])',
};
const special = {
    'binary-search': {data: '1 3 5 8', target: '5'},
    'merge-halves': {data: '1 4 9', second: '2 4'},
    'ring-buffer': {text: '+++--++++-'},
    'letter-counts': {text: 'level'},
    'find-cycle': {size: '5', target: '2'},
    unique: {data: '3 1 3 2 1'},
};

function getFrames(name, texts = {}) {
    const algorithm = algorithms[name];
    const result = readInput(algorithm, {...samples, ...special[name], ...texts});
    assert.ok('input' in result, `${name}: ${result.problem}`);
    return algorithm.run(result.input);
}

const lastCells = (name, texts, title) => {
    const row = getFrames(name, texts)
        .at(-1)
        .rows.find(({kind, title: own}) => kind === 'cells' && (title === undefined || own === title));
    return [...row.items].sort((a, b) => a.at - b.at).map(item => item.text);
};

test('sensor loops show the last failed condition and include the final sensor only with <=', () => {
    for (const n of [1, 4, 10]) {
        const frames = getFrames('sensor-loops', {size: String(n)});
        const counts = frames.at(-1).rows.map(row => row.items.filter(item => item.tone === 'done').length);
        assert.deepEqual(counts, [n - 1, n]);
        assert.equal(frames.filter(frame => frame.line === 'first').length, n - 1);
        assert.equal(frames.filter(frame => frame.line === 'second').length, n);
        assert.equal(Object.fromEntries(frames.at(-1).values).i, n + 1);
    }
});

test('division shows the integer and fractional share for empty, odd and even reserves', () => {
    assert.ok(parseSteps('division', 'size: 5'));
    assert.equal(parseSteps('division', 'size: 11'), null);
    for (const {n, whole, fractional, remainder} of [
        {n: 0, whole: 0, fractional: 0, remainder: 0},
        {n: 5, whole: 2, fractional: 2.5, remainder: 1},
        {n: 6, whole: 3, fractional: 3, remainder: 0},
    ]) {
        const frames = getFrames('division', {size: String(n)});
        assert.deepEqual(frames.map(({line}) => line), ['integer', 'fractional', 'result']);
        assert.deepEqual(Object.fromEntries(frames.at(-1).values), {
            n,
            wholePerCompartment: whole,
            fractionalPerCompartment: fractional,
            integerRemainder: remainder,
        });
        const groups = frames.at(-1).rows.find(({kind}) => kind === 'groups').groups;
        assert.deepEqual(
            groups.map(({label, items}) => [label, ...items.map(({text}) => text)]),
            [
                ['n / 2', `Отсек A: ${whole}`, `Отсек B: ${whole}`, `Остаток: ${remainder}`],
                ['n / 2.0', `Отсек A: ${fractional}`, `Отсек B: ${fractional}`, 'Остаток: 0'],
            ],
        );
    }
});

for (const name of Object.keys(algorithms)) {
    test(`${name}: every frame is complete`, () => {
        const {lines, text} = readCode(algorithms[name].code);
        assert.ok(!text.includes('//@'));
        const frames = getFrames(name);
        assert.ok(frames.length > 2);
        for (const frame of frames) {
            assert.ok(frame.line in lines, `${name}: no code line "${frame.line}"`);
            assert.ok(frame.note.length > 0 && frame.note.length <= 130, frame.note);
            assert.ok(!/undefined|NaN/.test(JSON.stringify(frame)), JSON.stringify(frame));
            for (const row of frame.rows) {
                if (row.kind !== 'cells') continue;
                const ids = row.items.map(item => item.id);
                assert.equal(new Set(ids).size, ids.length, `${name}: repeated id`);
                const places = row.items.map(item => item.at);
                assert.equal(new Set(places).size, places.length, `${name}: two values in one cell`);
                assert.ok(places.every(at => at >= 0 && at < row.slots));
            }
        }
        const used = new Set(frames.map(frame => frame.line));
        assert.ok(used.size > 1, `${name}: the highlighted line never moves`);
    });
}

for (const name of ['bubble-sort', 'selection-sort', 'insertion-sort']) {
    test(`${name}: sorts any input`, () => {
        for (const data of ['5 1 4 2', '1 2 3', '9 8 7 6 5', '4 4 1 4', '2 1']) {
            const sorted = data.split(' ').toSorted((a, b) => a - b);
            assert.deepEqual(lastCells(name, {data}), sorted);
        }
    });
}

test('algorithms come to the right answer', () => {
    assert.deepEqual(lastCells('merge-halves', {}, 'merged'), ['1', '2', '4', '4', '9']);
    assert.deepEqual(lastCells('reverse-array', {data: '1 2 3 4 5'}), ['5', '4', '3', '2', '1']);
    assert.deepEqual(lastCells('insert-shift', {data: '8 12 16', size: '1', target: '10'}), ['8', '10', '12', '16']);
    assert.deepEqual(lastCells('prefix-sums', {data: '4 2 7'}, 'prefix'), ['0', '4', '6', '13']);
    assert.deepEqual(lastCells('difference-array', {}, 'light'), ['0', '2', '3', '3', '1', '1']);
    assert.deepEqual(lastCells('window-max', {data: '3 1 2 5 4 1 1', size: '3'}, 'максимумы'), [
        '3',
        '5',
        '5',
        '5',
        '4',
    ]);
    assert.deepEqual(lastCells('unique', {data: '3 1 3 2 1'}, 'result'), ['3', '1', '2']);
    assert.deepEqual(lastCells('partition', {data: '7 2 9 4 5'}), ['2', '4', '5', '7', '9']);
    assert.deepEqual(lastCells('sift-down', {data: '2 7 5 3 6'}), ['7', '6', '5', '3', '2']);
    assert.match(getFrames('binary-search').at(-1).note, /Нашли/);
    assert.match(getFrames('binary-search', {target: '4'}).at(-1).note, /нет/);
    assert.match(getFrames('brackets').at(-1).note, /true/);
    assert.match(getFrames('brackets', {text: '(a[b)]'}).at(-1).note, /false/);
    assert.match(getFrames('find-cycle', {size: '6', target: '3'}).at(-1).note, /есть цикл/);
    assert.match(getFrames('find-cycle', {size: '5', target: '0'}).at(-1).note, /цикла нет/);
    assert.match(getFrames('pair-sum', {data: '18 25 7 32', target: '50'}).at(-1).note, /0 и 3/);
});

test('parses a steps block and rejects wrong names and data', () => {
    assert.deepEqual(parseSteps('bubble-sort', 'data: 5 1 4\n').texts, {data: '5 1 4'});
    assert.equal(parseSteps('bubble-sort', 'data: 5 1 4').hasCode, true);
    assert.equal(parseSteps('bubble-sort', 'data: 5 1 4\ncode: none').hasCode, false);
    assert.equal(parseSteps('no-such-sort', 'data: 5 1 4'), null);
    assert.equal(parseSteps('constructor', ''), null);
    assert.equal(parseSteps('bubble-sort', 'data: 5'), null);
    assert.equal(parseSteps('bubble-sort', 'data: 5 x'), null);
    assert.equal(parseSteps('bubble-sort', 'target: 5'), null);
    assert.equal(parseSteps('binary-search', 'data: 5 1\ntarget: 1'), null);
});

const diagram = `Order | заказ | Context
  Price()
IPricing <interface> | правило цены | Strategy
  Apply(total)

NightPrice | ночью вдвое дешевле
---
Order -> IPricing: держит тариф
NightPrice => IPricing
---
1. Order > IPricing: Заказ просит посчитать цену.
2. IPricing > NightPrice: Отвечает ночной тариф.
> Новый тариф не меняет \`Order\`.`;

test('parses a diagram with layers, arrows and steps', () => {
    const {nodes, edges, steps, caption} = parseDiagram(diagram);
    assert.deepEqual(
        nodes.map(({name, layer}) => [name, layer]),
        [
            ['Order', 0],
            ['IPricing', 0],
            ['NightPrice', 1],
        ],
    );
    assert.deepEqual(nodes[1], {
        name: 'IPricing',
        kind: 'interface',
        about: 'правило цены',
        role: 'Strategy',
        members: ['Apply(total)'],
        layer: 0,
    });
    assert.deepEqual(
        edges.map(edge => edge.kind),
        ['uses', 'is'],
    );
    assert.deepEqual(steps[1], {
        nodes: ['IPricing', 'NightPrice'],
        edge: 1,
        reverse: true,
        note: 'Отвечает ночной тариф.',
    });
    assert.match(caption, /Новый тариф/);
});

test('rejects diagrams with unknown boxes, arrows or no caption', () => {
    assert.equal(parseDiagram(diagram.replace('Order -> IPricing', 'Order -> IPrice')), null);
    assert.equal(parseDiagram(diagram.replace('1. Order > IPricing', '1. Order > NightPrice')), null);
    assert.equal(parseDiagram(diagram.replace('<interface>', '<contract>')), null);
    assert.equal(parseDiagram(diagram.replace(/> Новый.*/, '')), null);
});

test('boxes of a diagram do not overlap', () => {
    const {boxes, left, width, height, paths} = layoutDiagram(parseDiagram(diagram));
    assert.equal(paths.length, 2);
    for (const [index, a] of boxes.entries()) {
        assert.ok(a.x >= left && a.x + a.width <= left + width && a.y >= 0 && a.y + a.height <= height);
        for (const b of boxes.slice(index + 1)) {
            const apart =
                a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
            assert.ok(apart, `${a.node.name} and ${b.node.name}`);
        }
    }
});
