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

test('numbers the rows that the database numbers and fills the columns an insert leaves out', () => {
    const [crew] = readTables(`
        CREATE TABLE crew (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text, tags jsonb);
        INSERT INTO crew (name) VALUES ('Мира'), ('Рен');
        INSERT INTO crew (tags, name) VALUES ('{"tea": [1, 2]}', 'Кай');
    `);
    assert.deepEqual(crew.rows, [
        ['1', 'Мира', null],
        ['2', 'Рен', null],
        ['3', 'Кай', '{"tea": [1, 2]}'],
    ]);
});

test('fills in the values a column has by default', () => {
    const [jobs] = readTables(`
        CREATE TABLE jobs (title text, status text NOT NULL DEFAULT 'new', tries int DEFAULT 0, made date DEFAULT now());
        INSERT INTO jobs (title) VALUES ('Чай');
    `);
    assert.deepEqual(jobs.rows, [['Чай', 'new', '0', null]]);
});

test('counts the rows a query fills in and passes over roles', () => {
    const [sales] = readTables(`
        CREATE TABLE sales (id int, day date);
        INSERT INTO sales (id, day) SELECT n, date '2092-01-01' + n FROM generate_series(1, 20000) AS n;
        CREATE ROLE station;
        GRANT SELECT ON sales TO station;
        ANALYZE sales;
    `);
    assert.equal(sales.filled, 20000);
    assert.deepEqual(sales.rows, []);
});

test('gives up on commands it does not know', () => {
    assert.equal(readTables('CREATE VIEW v AS SELECT 1;'), null);
    assert.equal(readTables('CREATE TABLE t (a, b); INSERT INTO t VALUES (1);'), null);
    assert.equal(readTables(''), null);
});

test('reads the tables of every SQL exercise', () => {
    for (const directory of ['sql/basics', 'postgresql/basics']) {
        const course = new URL(`../../../../content/courses/${directory}/`, import.meta.url);
        const files = readdirSync(course, {recursive: true}).filter(file => /-ex-\d+\.json$/.test(file));
        assert.ok(files.length > 0);
        for (const file of files)
            assert.ok(readTables(JSON.parse(readFileSync(new URL(file, course), 'utf8')).database), file);
    }
});
