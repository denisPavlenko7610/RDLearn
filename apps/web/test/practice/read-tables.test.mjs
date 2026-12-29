import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {readTables} from '../../src/practice/database/read-tables.ts';

test('reads columns, keys and rows of the commands', () => {
    const [crew, seats] = readTables(`
        CREATE TABLE crew (id INTEGER PRIMARY KEY, name TEXT NOT NULL CHECK (length(name) < 9), chief_id INTEGER REFERENCES crew (id));
        INSERT INTO crew VALUES (1, 'О''Нил; гость', NULL), (2, 'Кай, (Рен)', 1);
        CREATE TABLE seats (flight_id INTEGER, person_id INTEGER, PRIMARY KEY (flight_id, person_id));
    `);
    assert.deepEqual(crew.columns, [
        {name: 'id', isKey: true, target: undefined},
        {name: 'name', isKey: false, target: undefined},
        {name: 'chief_id', isKey: false, target: 'crew'},
    ]);
    assert.deepEqual(crew.rows, [
        ['1', "О'Нил; гость", null],
        ['2', 'Кай, (Рен)', '1'],
    ]);
    assert.deepEqual(
        seats.columns.map(column => column.isKey),
        [true, true],
    );
});

test('gives up on commands it does not know', () => {
    assert.equal(readTables('CREATE VIEW v AS SELECT 1;'), null);
    assert.equal(readTables('CREATE TABLE t (a, b); INSERT INTO t VALUES (1);'), null);
    assert.equal(readTables(''), null);
});

test('reads the tables of every SQL exercise', () => {
    const course = new URL('../../../../content/courses/sql/basics/', import.meta.url);
    const files = readdirSync(course, {recursive: true}).filter(file => /-ex-\d+\.json$/.test(file));
    assert.ok(files.length > 0);
    for (const file of files)
        assert.ok(readTables(JSON.parse(readFileSync(new URL(file, course), 'utf8')).database), file);
});
