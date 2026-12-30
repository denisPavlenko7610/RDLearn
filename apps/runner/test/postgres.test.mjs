import assert from 'node:assert/strict';
import {test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {createPostgres} from '../src/workers/postgres.ts';
import {executeScript} from '../src/workers/script-worker.ts';
import {splitStatements} from '../src/workers/statements.ts';

const startServer = () => PGlite.create();
const postgres = createPostgres(await startServer(), startServer);
const run = (source, data) => executeScript('PostgreSQL', postgres, source, data);
const crew = `CREATE TABLE crew (id int PRIMARY KEY, name text, tags text[]);
INSERT INTO crew VALUES (1, 'Мира', '{tea}'), (2, 'Рен', NULL);`;

test('splits a script only by the semicolons that end statements', () => {
    const texts = source => splitStatements(source).map(({text}) => text);
    assert.deepEqual(texts("SELECT 'a;''b'; SELECT \"x;y\"; ; SELECT E'\\';' "), [
        "SELECT 'a;''b'",
        'SELECT "x;y"',
        "SELECT E'\\';' ",
    ]);
    assert.deepEqual(texts('/* a; /* b; */ ; */ SELECT 1 -- one; two\n;'), ['SELECT 1 -- one; two\n']);
    assert.deepEqual(texts('DO $x$ BEGIN; $$ ; END $x$; SELECT a$b$ FROM t; SELECT 2'), [
        'DO $x$ BEGIN; $$ ; END $x$',
        'SELECT a$b$ FROM t',
        'SELECT 2',
    ]);
    assert.equal(splitStatements('-- note\n  SELECT 1')[0].start, 10);
});

test('prints rows as the server writes them and starts every run from the same tables', async () => {
    const data = {database: crew};
    const {stdout} = await run(
        'SELECT id > 1 AS late, tags FROM crew ORDER BY id;\nSELECT \'{"b": 1}\'::jsonb AS j;',
        data,
    );
    assert.equal(stdout, 'late | tags\nf | {tea}\nt | NULL\n\nj\n{"b": 1}\n');
    await run(
        'DROP TABLE crew; CREATE SCHEMA other; CREATE ROLE guest; GRANT USAGE ON SCHEMA other TO guest; BEGIN;',
        data,
    );
    const again = await run(
        "SELECT count(*) FROM crew; CREATE SCHEMA other; CREATE ROLE guest; DO $$ BEGIN RAISE NOTICE 'hi'; END $$",
        data,
    );
    assert.equal(again.stdout, 'count\n2\nNOTICE: hi\n');
});

test('tells the line of a mistake and the hint of the server', async () => {
    const typo = await run('SELECT 1;\nSELECT\n  nam FROM crew;', {database: crew});
    assert.equal(typo.outcome, 'compile-error');
    assert.deepEqual([typo.diagnostics[0].line, typo.diagnostics[0].column, typo.stdout], [3, 3, '?column?\n1\n']);
    assert.match(typo.diagnostics[0].message, /does not exist\nHINT: Perhaps you meant/);
    const twice = await run("\nINSERT INTO crew VALUES (1, 'X')", {database: crew});
    assert.equal(twice.outcome, 'runtime-error');
    assert.match(twice.stderr, /duplicate key[^\n]*\nDETAIL: Key \(id\)=\(1\) already exists\.\nСтрока 2/);
    const denied = await run('CREATE ROLE guest; SET ROLE guest; SELECT * FROM crew', {database: crew});
    assert.match(denied.stderr, /permission denied for table crew/);
});

test('checks a change with a query and with other data', async () => {
    const data = {
        database: crew,
        setup: "INSERT INTO crew VALUES (3, 'Кай');",
        query: 'SELECT name FROM crew ORDER BY id',
    };
    assert.equal(
        (await run('UPDATE crew SET name = upper(name) WHERE tags IS NULL', data)).stdout,
        'name\nМира\nРЕН\nКАЙ\n',
    );
});
