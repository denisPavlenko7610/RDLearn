import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isRunnerRequest, isWorkerResult} from '../src/protocol.ts';

const arithmeticTest = {name: 'sum', left: 19, right: 23, expected: 42};
const result = {
    id: 'request-1',
    status: 'passed',
    stdout: '',
    stderr: '',
    diagnostics: [],
    tests: [{name: 'sum', passed: true, expected: 42, actual: 42}],
    durationMs: 3,
};

test('accepts valid frame requests and worker results', () => {
    assert.equal(isRunnerRequest({channel: 'rdlearn-runner-v1', type: 'hello'}), true);
    assert.equal(
        isRunnerRequest({
            channel: 'rdlearn-runner-v1',
            type: 'cancel',
            id: 'request-1',
        }),
        true,
    );
    assert.equal(
        isRunnerRequest({
            channel: 'rdlearn-runner-v1',
            type: 'run',
            id: 'request-1',
            source: 'Console.WriteLine(1);',
            stdin: '42',
        }),
        true,
    );
    assert.equal(
        isRunnerRequest({
            channel: 'rdlearn-runner-v1',
            type: 'check',
            id: 'request-1',
            source: 'public static class Solution {}',
            tests: [arithmeticTest, {name: 'output', expectedStdout: '42'}],
        }),
        true,
    );
    assert.equal(isWorkerResult(result), true);
});

test('rejects malformed or mismatched frame requests and worker results', () => {
    assert.equal(isRunnerRequest({channel: 'other', type: 'hello'}), false);
    assert.equal(isRunnerRequest({channel: 'rdlearn-runner-v1', type: 'cancel', id: ''}), false);
    assert.equal(
        isRunnerRequest({
            channel: 'rdlearn-runner-v1',
            type: 'run',
            id: 'request-1',
            source: 'Console.ReadLine();',
            stdin: 42,
        }),
        false,
    );
    assert.equal(
        isRunnerRequest({
            channel: 'rdlearn-runner-v1',
            type: 'run',
            id: 'request-1',
            source: 'Console.ReadLine();',
            stdin: 'x'.repeat(32_001),
        }),
        false,
    );
    assert.equal(
        isRunnerRequest({
            channel: 'rdlearn-runner-v1',
            type: 'run',
            id: 'request-1',
            source: 42,
        }),
        false,
    );
    assert.equal(
        isRunnerRequest({
            channel: 'rdlearn-runner-v1',
            type: 'check',
            id: 'request-1',
            source: 'code',
            tests: [{...arithmeticTest, left: '19'}],
        }),
        false,
    );
    assert.equal(
        isRunnerRequest({
            channel: 'rdlearn-runner-v1',
            type: 'check',
            id: 'request-1',
            source: 'code',
        }),
        false,
    );
    assert.equal(isWorkerResult({...result, durationMs: -1}), false);
    assert.equal(isWorkerResult({...result, tests: [{name: 'sum', passed: true}]}), false);
});
