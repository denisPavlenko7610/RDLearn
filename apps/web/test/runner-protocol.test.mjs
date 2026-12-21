import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isRunnerMessage} from '../src/learning/runner-protocol.ts';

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
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v1', type: 'loading'}), true);
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v1', type: 'ready', parentStorageBlocked: false}), true);
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v1', type: 'startup-failure'}), true);
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v1', type: 'result', ...result}), true);
    assert.equal(
        isRunnerMessage({channel: 'rdlearn-runner-v1', type: 'failure', id: 'request-1', message: 'Unavailable'}),
        true,
    );
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v1', type: 'cancelled', id: 'request-1'}), true);
});

test('rejects messages with an invalid envelope or malformed result schema', () => {
    assert.equal(isRunnerMessage({channel: 'other', type: 'loading'}), false);
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v1', type: 'unknown'}), false);
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v1', type: 'ready', parentStorageBlocked: 'false'}), false);
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v1', type: 'result', ...result, id: ''}), false);
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v1', type: 'result', ...result, status: 'failed'}), false);
    assert.equal(
        isRunnerMessage({
            channel: 'rdlearn-runner-v1',
            type: 'result',
            ...result,
            diagnostics: [{...result.diagnostics[0], line: '1'}],
        }),
        false,
    );
    assert.equal(
        isRunnerMessage({
            channel: 'rdlearn-runner-v1',
            type: 'result',
            ...result,
            tests: [{...result.tests[0], passed: 'yes'}],
        }),
        false,
    );
    assert.equal(isRunnerMessage({channel: 'rdlearn-runner-v1', type: 'failure', id: 'request-1', message: 42}), false);
});
