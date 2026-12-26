import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isRunnerMessage} from '../../../../packages/runner-protocol/protocol.ts';

const result = {
    id: 'request-1',
    status: 'passed',
    stdout: '42\n',
    stderr: '',
    diagnostics: [{id: 'CS1001', message: 'Expected identifier', line: 1, column: 2, severity: 'Error'}],
    tests: [{name: 'case-1', passed: true, expected: 42, actual: 42}],
    durationMs: 17,
};

test('accepts valid lifecycle and result messages from the runner', () => {
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v2', type: 'loading'}), true);
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v2', type: 'ready', parentStorageBlocked: false}), true);
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v2', type: 'startup-failure'}), true);
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v2', type: 'result', ...result}), true);
    assert.equal(
        isRunnerMessage({channel: 'rdlearn-runner-v2', type: 'failure', id: 'request-1', message: 'Unavailable'}),
        true,
    );
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v2', type: 'cancelled', id: 'request-1'}), true);
});

test('rejects messages with an invalid envelope or malformed result schema', () => {
    assert.equal(isRunnerMessage({channel: 'other', type: 'loading'}), false);
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v2', type: 'unknown'}), false);
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v2', type: 'ready', parentStorageBlocked: 'false'}), false);
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v2', type: 'result', ...result, id: ''}), false);
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v2', type: 'result', ...result, status: 'failed'}), false);
    assert.equal(
        isRunnerMessage({
            channel: 'rdlearn-runner-v2',
            type: 'result',
            ...result,
            diagnostics: [{...result.diagnostics[0], line: '1'}],
        }),
        false,
    );
    assert.equal(
        isRunnerMessage({
            channel: 'rdlearn-runner-v2',
            type: 'result',
            ...result,
            tests: [{...result.tests[0], passed: 'yes'}],
        }),
        false,
    );
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v2', type: 'failure', id: 'request-1', message: 42}), false);
});

test('rejects the previous protocol version and requires the changed line', () => {
    const changed = {channel: 'rdlearn-runner-v2', type: 'result', ...result, status: 'input-changed', tests: []};
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v1', type: 'loading'}), false);
    assert.equal(isRunnerMessage({...changed, changedInput: 'int a = 1;'}), true);
    assert.equal(isRunnerMessage(changed), false);
    assert.equal(
        isRunnerMessage({...changed, status: 'failed-tests', tests: [{...result.tests[0], input: 5}]}),
        false,
    );
});
