import assert from 'node:assert/strict';
import {test} from 'node:test';
import {encodeStdinLine, isStdinWithinLimit, maxStdinLength, splitStdinLines} from '../src/workers/stdin.ts';

test('splits input into lines while preserving blank lines and treating a trailing newline as EOF', () => {
    assert.deepEqual(splitStdinLines('first\r\n\rsecond\n'), ['first', '', 'second']);
    assert.deepEqual(splitStdinLines('\n'), ['']);
    assert.deepEqual(splitStdinLines(''), []);
});

test('validates stdin size in UTF-16 units', () => {
    assert.equal(maxStdinLength, 32_000);
    assert.equal(isStdinWithinLimit('x'.repeat(maxStdinLength)), true);
    assert.equal(isStdinWithinLimit(`${'x'.repeat(maxStdinLength - 1)}😀`), false);
    assert.equal(isStdinWithinLimit(42), false);
});

test('encodes stdin lines as UTF-8 base64 for safe generated C# literals', () => {
    assert.equal(Buffer.from(encodeStdinLine('hello 😀'), 'base64').toString('utf8'), 'hello 😀');
});