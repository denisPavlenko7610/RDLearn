import assert from 'node:assert/strict';
import {test} from 'node:test';
import {getProgressStorageErrorMessage, isQuotaExceededError} from '../../src/infrastructure/progress/storage-error.ts';

test('identifies quota errors from browser storage and Dexie wrappers', () => {
    assert.equal(isQuotaExceededError(new DOMException('Storage full', 'QuotaExceededError')), true);
    assert.equal(isQuotaExceededError({name: 'BulkError', inner: {name: 'QuotaExceededError'}}), true);
    assert.equal(isQuotaExceededError({name: 'TransactionError', cause: {name: 'QuotaExceededError'}}), true);
    assert.equal(isQuotaExceededError({name: 'BulkError', failures: [{name: 'QuotaExceededError'}]}), true);
});

test('does not classify unrelated or cyclic errors as quota failures', () => {
    const error = {name: 'ConstraintError'};
    error.inner = error;

    assert.equal(isQuotaExceededError(error), false);
    assert.equal(isQuotaExceededError(new Error('Storage unavailable')), false);
});

test('returns a clear quota warning while preserving the fallback for other failures', () => {
    const quotaError = new DOMException('Storage full', 'QuotaExceededError');

    assert.match(getProgressStorageErrorMessage(quotaError, 'Fallback'), /места.*хранилище/i);
    assert.equal(getProgressStorageErrorMessage(new Error('Other failure'), 'Fallback'), 'Fallback');
});
