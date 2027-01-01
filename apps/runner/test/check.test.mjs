import assert from 'node:assert/strict';
import {test} from 'node:test';
import {checkOutput} from '../src/workers/check.ts';

const tests = [
    {name: 'one', requests: 'GET /a', expectedStdout: 'a\n'},
    {name: 'two', requests: 'GET /b', expectedStdout: 'b\n'},
];
const answer = (stdout, outcome = 'completed') => ({
    outcome,
    stdout,
    fullStdout: stdout,
    stderr: '',
    diagnostics: [],
});

test('sends the requests of every test and shows them beside the answer', async () => {
    const result = await checkOutput('', tests, async (code, {requests}) => answer(`${requests.at(-1)}\n`));
    assert.equal(result.status, 'passed');
    assert.deepEqual(result.tests.map(({input}) => input), ['GET /a', 'GET /b']);
});

test('does not return hidden test data after the first public failure', async () => {
    const hiddenTests = [
        {name: 'public', expectedStdout: 'a\n'},
        {name: 'hidden', expectedStdout: 'DO NOT DISCLOSE\n'},
    ];
    const attempted = [];
    const result = await checkOutput('', hiddenTests, async (code, test) => {
        attempted.push(test.name);
        return answer('wrong\n');
    });

    assert.equal(result.status, 'failed-tests');
    assert.deepEqual(attempted, ['public']);
    assert.equal(JSON.stringify(result).includes('DO NOT DISCLOSE'), false);
});

test('a server that stops on other requests shows which ones', async () => {
    const stop = answer('', 'runtime-error');
    const later = await checkOutput('', tests, async (code, {name}) => (name === 'one' ? answer('a\n') : stop));
    assert.equal(later.status, 'runtime-error');
    assert.equal(later.tests.at(-1).input, 'GET /b');
    assert.deepEqual((await checkOutput('', tests, async () => stop)).tests, []);
});
