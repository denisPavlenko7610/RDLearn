import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import variant from '@jitl/quickjs-wasmfile-release-sync';
import initSqlJs from 'sql.js';
import {bundleNodeModule} from '../../../packages/node-kit/bundle.ts';
import {createJavaScript} from '../src/workers/javascript.ts';
import {digest, hmac, pbkdf2, scrypt} from '../src/workers/node-crypto.ts';
import {executeScript} from '../src/workers/script-worker.ts';

const wasm = createRequire(import.meta.url).resolve('@jitl/quickjs-wasmfile-release-sync/wasm');
const javascript = createJavaScript(variant, await WebAssembly.compile(readFileSync(wasm)), {
    read: bundleNodeModule,
    sqlite: () => initSqlJs(),
});
const run = source => executeScript('JavaScript', (code, write) => javascript(code, write), source);
async function print(source) {
    const {stdout, stderr, outcome} = await run(source);
    assert.equal(outcome, 'completed', stderr);
    return stdout.trimEnd().split('\n');
}

test('hashes are the ones of Node.js', () => {
    const texts = ['', 'чай', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(300)].map(text => Buffer.from(text));
    for (const name of ['md5', 'sha1', 'sha256', 'sha512']) {
        for (const text of texts) {
            assert.deepEqual(Buffer.from(digest(name, text)), crypto.createHash(name).update(text).digest());
            assert.deepEqual(
                Buffer.from(hmac(name, text, texts[1])),
                crypto.createHmac(name, text).update(texts[1]).digest(),
            );
        }
    }
    const [password, salt] = [Buffer.from('пароль'), Buffer.from('соль')];
    assert.deepEqual(
        Buffer.from(pbkdf2('sha512', password, salt, 20, 100)),
        crypto.pbkdf2Sync(password, salt, 20, 100, 'sha512'),
    );
    assert.deepEqual(
        Buffer.from(scrypt(password, salt, 64, 1024, 8, 2)),
        crypto.scryptSync(password, salt, 64, {N: 1024, r: 8, p: 2}),
    );
});

test('the event loop goes through its phases in the order of Node.js', async () => {
    const lines = await print(`
        import {readFile, writeFile} from 'node:fs';
        setTimeout(() => console.log('timer'), 0);
        process.nextTick(() => console.log('tick'));
        Promise.resolve().then(() => console.log('promise'));
        console.log('sync');
        await new Promise(resolve => setTimeout(resolve, 10));
        writeFile('a.txt', 'a', () => {
            setTimeout(() => console.log('timer of a file'), 0);
            setImmediate(() => console.log('immediate'));
            Promise.resolve().then(() => console.log('promise of a file'));
            process.nextTick(() => console.log('tick of a file'));
        });`);
    // The top-level await makes the program a promise, so its promises go before process.nextTick.
    assert.deepEqual(lines, [
        'sync',
        'promise',
        'tick',
        'timer',
        'tick of a file',
        'promise of a file',
        'immediate',
        'timer of a file',
    ]);
});

test('without a top-level await process.nextTick is the first', async () => {
    const lines = await print(`
        Promise.resolve().then(() => console.log('promise'));
        process.nextTick(() => console.log('tick'));
        console.log('sync');`);
    assert.deepEqual(lines, ['sync', 'tick', 'promise']);
});

test('files, streams and paths work on a disk that lives for one run', async () => {
    const source = `
        import {mkdir, readdir, readFile, writeFile} from 'node:fs/promises';
        import {createReadStream, createWriteStream} from 'node:fs';
        import path from 'node:path';
        import {pipeline} from 'node:stream/promises';
        import {Transform} from 'node:stream';
        console.log(await readdir('.'));
        await mkdir('logs/old', {recursive: true});
        await writeFile(path.join('logs', 'a.txt'), 'чай\\nкофе');
        const upper = new Transform({transform: (chunk, encoding, done) => done(null, chunk.toString().toUpperCase())});
        await pipeline(createReadStream('logs/a.txt'), upper, createWriteStream('logs/b.txt'));
        console.log(await readFile('logs/b.txt', 'utf8'), await readdir('logs'));
        await readFile('none.txt').catch(error => console.log(error.code, error.message));`;
    const expected = [
        '[]',
        'ЧАЙ',
        "КОФЕ [ 'a.txt', 'b.txt', 'old' ]",
        "ENOENT ENOENT: no such file or directory, open 'none.txt'",
    ];
    assert.deepEqual(await print(source), expected);
    assert.deepEqual(await print(source), expected);
});

test('a request reaches a server of the same program, and nothing else', async () => {
    const lines = await print(`
        import {createServer} from 'node:http';
        const server = createServer(async (req, res) => {
            const chunks = [];
            for await (const chunk of req) chunks.push(chunk);
            res.writeHead(201, {'Content-Type': 'application/json'});
            res.end(JSON.stringify({method: req.method, url: req.url, body: Buffer.concat(chunks).toString()}));
        });
        server.listen(3000);
        const response = await fetch('http://localhost:3000/tea?hot=1', {method: 'POST', body: 'чай'});
        console.log(response.status, response.headers.get('content-length'), await response.json());
        server.close(() => console.log('closed'));
        await fetch('http://localhost:3000').catch(error => console.log(error.message, error.cause.code));
        await fetch('https://example.com').catch(error => console.log(error.cause.code));`);
    assert.deepEqual(lines, [
        `201 52 { method: 'POST', url: '/tea?hot=1', body: 'чай' }`,
        'closed',
        'fetch failed ECONNREFUSED',
        'ENOTFOUND',
    ]);
});

test('Express itself runs', async () => {
    const lines = await print(`
        import express, {Router} from 'express';
        const app = express();
        app.use(express.json());
        const teas = Router();
        teas.get('/:id', async (req, res) => {
            if (req.params.id === '9') throw Object.assign(new Error('none'), {status: 404});
            res.json({id: req.params.id, query: req.query});
        });
        teas.post('/', (req, res) => res.status(201).send(req.body.name));
        app.use('/teas', teas);
        app.use((error, req, res, next) => res.status(error.status).json({error: error.message}));
        const server = app.listen(3000);
        const ask = async (path, init) => {
            const response = await fetch('http://localhost:3000' + path, init);
            console.log(response.status, response.headers.get('content-type'), await response.text());
        };
        await ask('/teas/5?hot=1');
        await ask('/teas/9');
        await ask('/teas', {method: 'POST', headers: {'content-type': 'application/json'}, body: '{"name":"улун"}'});`);
    assert.deepEqual(lines, [
        '200 application/json; charset=utf-8 {"id":"5","query":{"hot":"1"}}',
        '404 application/json; charset=utf-8 {"error":"none"}',
        '201 text/html; charset=utf-8 улун',
    ]);
});

test('node:sqlite and node:test work, and a program may have several files', async () => {
    const lines = await print(`import assert from 'node:assert/strict';
import {test} from 'node:test';
import {find} from './store.js';
test('finds', () => assert.equal(find(1).name, 'улун'));
test('fails', () => assert.equal(1, 2));
// store.js
import {DatabaseSync} from 'node:sqlite';
const db = new DatabaseSync(':memory:');
db.exec('CREATE TABLE teas (id INTEGER PRIMARY KEY, name TEXT)');
console.log(db.prepare('INSERT INTO teas (name) VALUES (?)').run('улун'));
export const find = id => db.prepare('SELECT * FROM teas WHERE id = $id').get({id});`);
    assert.deepEqual(lines, [
        '{ changes: 1, lastInsertRowid: 1 }',
        '✔ finds',
        '✖ fails',
        'ℹ tests 2',
        'ℹ pass 1',
        'ℹ fail 1',
    ]);
});

test('errors name their line, and process.exit stops everything', async () => {
    const failed = await run(`import './b.js';
// b.js
import fs from 'node:fs';
process.stdout.write('part');
fs.readFileSync('none');`);
    assert.equal(failed.outcome, 'runtime-error');
    assert.equal(failed.stdout, 'part\n');
    assert.match(failed.stderr, /ENOENT[^]*Строка 5/);
    const stopped = await run(
        `process.on('exit', code => console.log('exit', code)); setInterval(() => {}, 5); process.exit(2); console.log('never');`,
    );
    assert.deepEqual([stopped.outcome, stopped.stdout], ['completed', 'exit 2\n']);
    const caught = await run(`
        process.on('uncaughtException', error => console.log('caught', error.message));
        setTimeout(() => { throw new Error('late'); }, 1);
        setTimeout(() => console.log('goes on'), 5);
        throw new Error('at once');`);
    assert.deepEqual([caught.outcome, caught.stdout], ['completed', 'caught at once\ncaught late\ngoes on\n']);
    assert.match((await run(`import x from 'left-pad';`)).stderr, /left-pad в браузере нет/);
});
