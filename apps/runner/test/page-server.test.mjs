import assert from 'node:assert/strict';
import {afterEach, beforeEach, test} from 'node:test';
import {startServer} from '../src/live/server.ts';

const original = {fetch: globalThis.fetch, EventSource: globalThis.EventSource, window: globalThis.window};
let entries;

beforeEach(() => {
    globalThis.window = globalThis;
    entries = [];
});
afterEach(() => Object.assign(globalThis, original));

const start = source => startServer({name: 'server.ts', source, firstLine: 1}, entry => entries.push(entry));

/** A stream of events: two of them after the last one that the page has seen. */
const newsServer = `export default (request: Request) => {
    const last = Number(request.headers.get('Last-Event-ID') ?? 0);
    const text = [last + 1, last + 2].map(id => \`id: \${id}\\ndata: шаг \${id}\\n\\n\`).join('');
    return new Response('retry: 10\\n\\n' + text, {headers: {'Content-Type': 'text/event-stream'}});
};`;

test('the function of server.ts answers the requests of the page', async () => {
    start(`export default async function (request: Request) {
        const {pathname, searchParams} = new URL(request.url);
        return Response.json({pathname, q: searchParams.get('q'), body: await request.json()}, {status: 201});
    }`);
    const response = await fetch('/api/parts?q=1', {method: 'POST', body: '{"name":"болт"}'});
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), {pathname: '/api/parts', q: '1', body: {name: 'болт'}});
    assert.deepEqual(entries[0], {number: 1, method: 'POST', path: '/api/parts?q=1'});
    assert.equal(entries[1].status, 201);
});

test('an exception is an error 500 and Response.error() is a lost connection', async context => {
    context.mock.method(console, 'error', () => {});
    start(`export default request => {
        if (request.url.endsWith('/lost')) return Response.error();
        throw new Error('бум');
    };`);
    assert.equal((await fetch('/boom')).status, 500);
    await assert.rejects(fetch('/lost'), TypeError);
    assert.equal(entries.at(-1).failure, 'lost');
});

test('the page may cancel a request while the server is busy', async () => {
    start('export default () => new Promise(() => {});');
    const stop = new AbortController();
    const answer = fetch('/slow', {signal: stop.signal});
    stop.abort();
    await assert.rejects(answer, {name: 'AbortError'});
    assert.equal(entries.at(-1).failure, 'aborted');
});

test('EventSource connects again and goes on after the last event', async () => {
    start(newsServer);
    const news = new EventSource('/live');
    const texts = [];
    await new Promise(done => {
        news.onmessage = event => {
            texts.push(event.data);
            if (texts.length === 4) {
                news.close();
                done();
            }
        };
    });
    assert.deepEqual(texts, ['шаг 1', 'шаг 2', 'шаг 3', 'шаг 4']);
    assert.equal(news.readyState, 2);
});

test('a refused stream is not repeated', async () => {
    start('export default () => new Response(null, {status: 401});');
    const news = new EventSource('/live');
    await new Promise(done => {
        news.onerror = done;
    });
    assert.equal(news.readyState, 2);
    assert.equal(entries.filter(({status}) => status === 401).length, 1);
});

test('server.ts without a function is explained', () => {
    assert.throws(() => start('const answer = 1;'), /export default/);
});
