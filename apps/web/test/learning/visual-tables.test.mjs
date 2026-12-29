import assert from 'node:assert/strict';
import {test} from 'node:test';
import {joinTables, parseJoin, parseQuery} from '../../src/learning/visual/tables.ts';

const join = `ships.id = flights.ship_id
---
ships
id | name
1 | Gull
4 | Snail
---
flights
ship_id | port
1 | Port
1 | Light
NULL | Bay
> Colours show pairs.`;

test('joins the tables the way SQL does', () => {
    const picture = parseJoin(join);
    const cells = kind => joinTables(picture, kind).answer.map(row => row.cells.join(' '));
    const pairs = ['1 Gull 1 Port', '1 Gull 1 Light'];
    assert.deepEqual(cells('JOIN'), pairs);
    assert.deepEqual(cells('LEFT JOIN'), [...pairs, '4 Snail  ']);
    assert.deepEqual(cells('RIGHT JOIN'), [...pairs, '   Bay']);
    assert.deepEqual(cells('FULL JOIN'), [...pairs, '4 Snail  ', '   Bay']);
    assert.deepEqual(
        joinTables(picture, 'LEFT JOIN').rightRows.map(row => row.isDropped ?? false),
        [false, false, true],
    );
});

test('rejects a join of unknown columns or tables', () => {
    assert.equal(parseJoin(join.replace('flights.ship_id', 'flights.ship')), null);
    assert.equal(parseJoin(join.replace('4 | Snail', '4')), null);
    assert.equal(parseJoin(join.replace('> Colours show pairs.', '')), null);
});

test('reads the stages of a query', () => {
    const query = `SELECT guest
FROM orders
WHERE price > 5
=== FROM orders
guest | price
Kai | 8
> All rows.
=== WHERE price > 5
guest | price
- Ren | 5
2) Kai | 8
> The cheap one is gone.`;
    const {lines, stages} = parseQuery(query);
    assert.equal(lines.length, 3);
    assert.deepEqual(stages[1], {
        line: 2,
        columns: ['guest', 'price'],
        rows: [
            {cells: ['Ren', '5'], isDropped: true},
            {cells: ['Kai', '8'], group: 1},
        ],
        note: 'The cheap one is gone.',
    });
    assert.equal(parseQuery(query.replace('=== WHERE price > 5', '=== WHERE price > 6')), null);
});
