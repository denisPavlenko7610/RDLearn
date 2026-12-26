import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isCurrentRunnerResponse} from '../../src/practice/runtime/runner-response.ts';

test('accepts a response for the active request', () => {
    assert.equal(isCurrentRunnerResponse('active-request', 'active-request'), true);
});

test('ignores a response from an earlier request', () => {
    assert.equal(isCurrentRunnerResponse('new-request', 'stale-request'), false);
});

test('ignores responses when no request is active', () => {
    assert.equal(isCurrentRunnerResponse(null, 'finished-request'), false);
    assert.equal(isCurrentRunnerResponse(undefined, 'finished-request'), false);
});
