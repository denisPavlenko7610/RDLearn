import assert from 'node:assert/strict';
import test from 'node:test';
import {capOutput, maxStderrLength, maxStdoutLength, outputTruncatedMarker} from '../src/workers/output-cap.ts';

test('preserves output below and at the configured cap', () => {
    const output = 'x'.repeat(maxStdoutLength);

    assert.equal(capOutput('short output', maxStdoutLength), 'short output');
    assert.equal(capOutput(output, maxStdoutLength), output);
});

test('truncates oversized output within the cap and marks it', () => {
    for (const limit of [maxStdoutLength, maxStderrLength]) {
        const output = 'x'.repeat(limit + 1);
        const capped = capOutput(output, limit);

        assert.ok(capped.length <= limit);
        assert.ok(capped.endsWith(outputTruncatedMarker));
    }
});