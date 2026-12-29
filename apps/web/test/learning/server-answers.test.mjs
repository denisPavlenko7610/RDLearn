import assert from 'node:assert/strict';
import {test} from 'node:test';
import {remarkRequests, splitRequests} from '../../src/learning/lessons/activities/requests.ts';
import {splitAnswers} from '../../src/learning/lessons/activities/server-answers.ts';

const source = 'app.Run();\n\n---\nGET /depot\nX-Pass: 7\n';

test('separates the server from the requests sent to it', () => {
    assert.deepEqual(splitRequests(source), {code: 'app.Run();', requests: 'GET /depot\nX-Pass: 7'});
    assert.deepEqual(splitRequests('app.Run();\n'), {code: 'app.Run();', requests: ''});
});

test('keeps the requests out of the highlighted code and leaves other languages alone', () => {
    const server = {type: 'code', lang: 'aspnet', value: source};
    const table = {type: 'code', lang: 'text', value: 'a\n---\nb'};
    remarkRequests()({type: 'root', children: [server, table]});
    assert.equal(server.value, 'app.Run();');
    assert.deepEqual(server.data, {hProperties: {dataRequests: 'GET /depot\nX-Pass: 7'}});
    assert.deepEqual(table, {type: 'code', lang: 'text', value: 'a\n---\nb'});
});

test('marks requests, journal lines and only the first status after a request', () => {
    const output = 'GET /depot\ninfo: opened\n200 OK\n404 lamps\n\nPOST /login\n302 Found\nGET /roof\n404 Not Found\n';
    const kinds = splitAnswers(output).map(({kind}) => kind);
    assert.deepEqual(kinds.filter(Boolean), ['request', 'log', 'good', 'request', 'moved', 'request', 'bad']);
    assert.equal(splitAnswers(output).map(({text}) => text).join(''), output);
});
