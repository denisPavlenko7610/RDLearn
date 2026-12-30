import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import variant from '@jitl/quickjs-wasmfile-release-sync';
import initSqlJs from 'sql.js';
import ts from 'typescript-browser';
import {checkOutput} from '../src/workers/check.ts';
import {createJavaScript} from '../src/workers/javascript.ts';
import {executeScript} from '../src/workers/script-worker.ts';
import {createSql} from '../src/workers/sqlite.ts';
import {createTypeScript} from '../src/workers/typescript.ts';
import {readTypeScriptLib, typeScriptLibName} from '../typescript-lib.ts';

const wasm = createRequire(import.meta.url).resolve('@jitl/quickjs-wasmfile-release-sync/wasm');
const javascript = createJavaScript(variant, await WebAssembly.compile(readFileSync(wasm)));
const sql = createSql(await initSqlJs());
const typescript = createTypeScript(ts, readTypeScriptLib(), typeScriptLibName, javascript);
const js = (source) => executeScript('JavaScript', (code, write) => javascript(code, write), source);
const tsRun = (source) => executeScript('TypeScript', typescript, source);
const query = (source, data) => executeScript('SQL', sql, source, data);
const crew = `CREATE TABLE crew (id INTEGER PRIMARY KEY, name TEXT, age INTEGER);
INSERT INTO crew VALUES (1, 'Мира', 31), (2, 'Рен', 27), (3, 'Кай', NULL);`;

test('JavaScript prints values the way Node does', async () => {
    const source = `
        class Point { constructor() { this.x = 1; } }
        const loop = {name: 'loop'}; loop.self = loop;
        console.log('text', 1, -0, 5n, null, undefined, true);
        console.log(['a', "it's", [1, [2, [3, [4]]]]], {a: 1, 'b-c': [], d: {}});
        console.log(new Point(), new Map([['a', 1]]), new Set([1, 2]), Point, () => {}, function go() {});
        console.log(loop, [1, , 3], new Error('oops'), [new Error('in')], Promise.resolve(42), new Promise(() => {}));
        console.log({text: 'x'.repeat(50), more: 'y'.repeat(30)});`;
    const {stdout, stderr, outcome} = await js(source);
    assert.equal(stderr, '');
    assert.equal(outcome, 'completed');
    assert.deepEqual(stdout.split('\n'), [
        'text 1 -0 5n null undefined true',
        `[ 'a', "it's", [ 1, [ 2, [Array] ] ] ] { a: 1, 'b-c': [], d: {} }`,
        "Point { x: 1 } Map(1) { 'a' => 1 } Set(2) { 1, 2 } [class Point] [Function (anonymous)] [Function: go]",
        "{ name: 'loop', self: [Circular] } [ 1, <empty item>, 3 ] Error: oops [ [Error: in] ] Promise { 42 } Promise { <pending> }",
        '{',
        `  text: '${'x'.repeat(50)}',`,
        `  more: '${'y'.repeat(30)}'`,
        '}',
        '',
    ]);
});

test('JavaScript runs microtasks before timers and waits for await', async () => {
    const {stdout} = await js(`
        setTimeout(() => console.log('late'), 200);
        setTimeout(() => console.log('timer'), 0);
        let ticks = 0;
        const id = setInterval(() => { console.log('tick', ++ticks); if (ticks === 2) clearInterval(id); }, 5);
        Promise.resolve().then(() => console.log('promise'));
        queueMicrotask(() => console.log('microtask'));
        console.log('first');
        await new Promise(resolve => setTimeout(resolve, 300));
        console.log('last');`);
    assert.equal(stdout, 'first\npromise\nmicrotask\ntimer\ntick 1\ntick 2\nlate\nlast\n');
});

test('JavaScript reports the kind and the line of an error', async () => {
    const syntax = await js('let a = 1;\nlet = ;');
    assert.equal(syntax.outcome, 'compile-error');
    assert.equal(syntax.diagnostics[0].line, 2);
    for (const [source, message] of [
        ['console.log(1);\nmissing.call();', /ReferenceError: .*missing[\s\S]*Строка 2/],
        ['JSON.parse("{");', /SyntaxError[\s\S]*Строка 1/],
        ['throw 5', /Uncaught 5/],
        ['\nawait Promise.reject(new Error("later"))', /Error: later[\s\S]*Строка 2/],
        ['setTimeout(() => {\nthrow new TypeError("in timer") }, 0)', /TypeError: in timer[\s\S]*Строка 2/],
        ['await new Promise(() => {})', /никогда не завершится/],
        ['import tea from "tea"', /Модуля tea в браузере нет/],
        ['import tea from "./tea.js"', /Файла tea.js здесь нет/],
        ['function f() { f(); } f();', /рекурсия/],
        ['const all = []; while (true) all.push(new Uint8Array(1_000_000));', /памяти/],
        ['while (true) { try { console.log(1); } catch {} }', /Слишком много строк/],
    ]) {
        const {outcome, stderr} = await js(source);
        assert.equal(outcome, 'runtime-error', source);
        assert.match(stderr, message);
    }
    assert.deepEqual((await js('console.error("bad"); console.log("good")')).stderr, 'bad\n');
});

test('JavaScript programs can catch deep recursion and do not share state', async () => {
    const depth = await js('let n = 0; function f() { n++; f(); } try { f(); } catch { console.log(n > 300); }');
    assert.equal(depth.stdout, 'true\n');
    await js('globalThis.leak = 1');
    assert.equal((await js('console.log(typeof leak, typeof write, typeof fetch)')).stdout, 'undefined undefined undefined\n');
});

test('SQL prints tables and rebuilds the database for every run', async () => {
    const data = {database: crew};
    assert.equal(
        (await query("SELECT name, age FROM crew ORDER BY id;\nSELECT 'a\nb' AS text, 1.5 AS n;", data)).stdout,
        'name | age\nМира | 31\nРен | 27\nКай | NULL\n\ntext | n\na\\nb | 1.5\n',
    );
    assert.equal((await query('SELECT name FROM crew WHERE age > 99', data)).stdout, 'name\n');
    await query('DROP TABLE crew', data);
    assert.equal((await query('SELECT COUNT(*) AS n FROM crew', data)).stdout, 'n\n3\n');
});

test('SQL reports the line of an error and stops endless queries', async () => {
    const data = {database: crew};
    const syntax = await query('SELECT 1;\n-- note\nSELECT name\nFORM crew;', data);
    assert.equal(syntax.outcome, 'compile-error');
    assert.deepEqual([syntax.diagnostics[0].line, syntax.stdout], [4, '1\n1\n']);
    assert.equal((await query('SELECT id,\n  nme FROM crew', data)).diagnostics[0].line, 2);
    const failed = await query("SELECT 1;\n\nINSERT INTO crew VALUES (1, 'X', 1);", data);
    assert.equal(failed.outcome, 'runtime-error');
    assert.match(failed.stderr, /UNIQUE constraint failed: crew.id\nСтрока 3/);
    const endless = 'WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n) SELECT i FROM n';
    assert.match((await query(endless)).stderr, /Слишком много строк/);
});

test('SQL checks compare rows, other data and the state after a change', async () => {
    const check = (source, tests) =>
        checkOutput(source, tests, (code, {setup, query: control}) => query(code, {database: crew, setup, query: control}));
    const expectedStdout = 'name\nМира\nРен\n';
    const adults = {name: 'crew', expectedStdout};
    const other = {
        name: 'other',
        setup: "INSERT INTO crew VALUES (4, 'Иона', 40);",
        expectedStdout: 'name\nМира\nРен\nИона\n',
        anyOrder: true,
    };
    const right = 'SELECT name FROM crew WHERE age > 20';
    const reversed = `${right} ORDER BY id DESC`;
    assert.equal((await check(right, [adults, other])).status, 'passed');
    assert.equal((await check(reversed, [adults])).status, 'failed-tests');
    assert.equal((await check(reversed, [{...adults, anyOrder: true}, other])).status, 'passed');
    const constant = await check("SELECT 'Мира' AS name UNION ALL SELECT 'Рен'", [adults, other]);
    assert.equal(constant.status, 'failed-tests');
    assert.equal(constant.tests[1].input, other.setup);

    const change = {name: 'change', query: 'SELECT age FROM crew WHERE id = 3', expectedStdout: 'age\n30\n'};
    assert.equal((await check('UPDATE crew SET age = 30 WHERE id = 3; SELECT 1;', [change])).status, 'passed');
    assert.equal((await check('SELECT 1', [change])).tests[0].actual, 'age\nNULL\n');
});

test('TypeScript names every type error and does not run the program', async () => {
    const {outcome, stdout, diagnostics} = await tsRun(`console.log('start');
const age: number = 'ten';
const crew = [{name: 'Mira'}];
crew[0].rank;`);
    assert.equal(outcome, 'compile-error');
    assert.equal(stdout, '');
    assert.deepEqual(diagnostics.map(({id, line, column}) => [id, line, column]), [['TS2322', 2, 7], ['TS2339', 4, 9]]);
    assert.match(diagnostics[0].message, /not assignable to type 'number'/);
});

test('TypeScript shows broken syntax without the errors it causes', async () => {
    const {diagnostics} = await tsRun('let speed = ;\nconsole.log(speeed);');
    assert.deepEqual(diagnostics.map(({id, line}) => [id, line]), [['TS1109', 1]]);
});

test('TypeScript runs enums and decorators and finds the line of a crash in the source', async () => {
    const {stdout, stderr, outcome} = await tsRun(`interface Ship {
    name: string;
}

enum State { Docked, Flying }
function log(_: Function, {name}: ClassMethodDecoratorContext) { console.log('method', String(name)); }
class Dock { @log open(ship: Ship): string { return ship.name; } }
console.log(State[1], new Dock().open({name: 'Gull'}));
function fail(): never {
    throw new Error('stop');
}
fail();`);
    assert.equal(outcome, 'runtime-error');
    assert.equal(stdout, 'method open\nFlying Gull\n');
    assert.match(stderr, /Error: stop\nСтрока 10,/);
});

test('TypeScript knows only what the runner has', async () => {
    const {diagnostics} = await tsRun('document.title;\nsetTimeout(() => console.log(1), 5);');
    assert.deepEqual(diagnostics.map(({id}) => id), ['TS2584']);
});
