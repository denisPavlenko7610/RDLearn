import assert from 'node:assert/strict';
import test from 'node:test';
import {isSourceWithinLimit, maxSourceLength} from '../src/frame/source-limit.ts';

test('accepts source at the configured length limit', () => {
    assert.equal(isSourceWithinLimit('x'.repeat(maxSourceLength)), true);
});

test('rejects source over the configured length limit', () => {
    assert.equal(isSourceWithinLimit('x'.repeat(maxSourceLength + 1)), false);
});

test('counts JavaScript string length and rejects non-string source', () => {
    assert.equal(isSourceWithinLimit('😀'.repeat(maxSourceLength / 2)), true);
    assert.equal(isSourceWithinLimit('😀'.repeat(maxSourceLength / 2 + 1)), false);
    assert.equal(isSourceWithinLimit(undefined), false);
});