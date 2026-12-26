import assert from 'node:assert/strict';
import {test} from 'node:test';
import {confirmSourceReset} from '../../src/practice/editor/source-reset.ts';

test('does not ask for confirmation when the source already matches the starter', () => {
    let confirmationCount = 0;

    assert.equal(
        confirmSourceReset('starter', 'starter', () => {
            confirmationCount++;
            return false;
        }),
        true,
    );
    assert.equal(confirmationCount, 0);
});

test('allows a confirmed reset and preserves edited source when cancelled', () => {
    let prompt = '';
    const confirm = message => {
        prompt = message;
        return false;
    };

    assert.equal(confirmSourceReset('edited source', 'starter', confirm), false);
    assert.match(prompt, /изменения будут потеряны/i);
    assert.equal(
        confirmSourceReset('edited source', 'starter', () => true),
        true,
    );
});
