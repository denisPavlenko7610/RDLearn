import assert from 'node:assert/strict';
import {test} from 'node:test';
import initSqlJs from 'sql.js';
import {createSqliteBridge} from '../src/workers/sqlite-bridge.ts';

const sqlite = await initSqlJs();

function open(name = '') {
    const {bridge, reset} = createSqliteBridge(sqlite);
    const connection = bridge.open(name, true);
    const run = (sql, values = {}) => JSON.parse(bridge.run(connection, sql, JSON.stringify(values)));
    return {bridge, reset, connection, run};
}

test('keeps the types of values that JavaScript would mix up', () => {
    const {run} = open();
    const {results} = run("SELECT 5, 5.0, '5', NULL, x'0aff', 9007199254740993, @text, @bytes", {
        '@text': 't5',
        '@bytes': 'bCv8=',
    });
    assert.deepEqual(results[0].rows, [['i5', 'r5', 't5', null, 'bCv8=', 'i9007199254740993', 't5', 'bCv8=']]);
});

test('runs every statement of a command and counts only the changed rows', () => {
    const {run} = open();
    const {results} = run('CREATE TABLE a (id INTEGER); INSERT INTO a VALUES (1), (2); UPDATE a SET id = 3 RETURNING id;');
    assert.deepEqual(results.map(({changes, rows}) => [changes, rows.length]), [[-1, 0], [2, 0], [2, 2]]);
});

test('a file outlives its connection until the next program, a private database does not', () => {
    const {bridge, reset, connection, run} = open('depot.db');
    run('CREATE TABLE a (id INTEGER)');
    bridge.close(connection);
    const again = bridge.open('depot.db', true);
    assert.ok(JSON.parse(bridge.run(again, 'SELECT * FROM a', '{}')).results);
    reset();
    assert.equal(bridge.exists('depot.db'), false);
});

test('names the broken rule by the code of SQLite', () => {
    const {run} = open();
    run('CREATE TABLE a (id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE CHECK (code <> \'\'))');
    run("INSERT INTO a VALUES (1, 'A')");
    assert.equal(run("INSERT INTO a VALUES (2, 'A')").code, 2067);
    assert.equal(run('INSERT INTO a VALUES (2, NULL)').code, 1299);
    assert.equal(run("INSERT INTO a VALUES (2, '')").code, 275);
    assert.equal(run('SELECT * FROM b').code, 1);
});

test('counts decimal numbers that Entity Framework Core keeps as text', () => {
    const {run} = open();
    const sql = "SELECT ef_add('0.1', '0.2'), ef_compare('10.0', '9.5'), ef_negate(NULL), 'Маяк' REGEXP '^М'";
    assert.deepEqual(run(sql).results[0].rows, [['t0.3', 'r1', null, 'r1']]);
    assert.deepEqual(run("SELECT ef_sum(v), ef_avg(v) FROM (SELECT '1.5' AS v UNION ALL SELECT '2.5')").results[0].rows, [['t4.0', 't2.0']]);
});
