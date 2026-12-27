import assert from 'node:assert/strict';
import {test} from 'node:test';
import {findOutputDifference} from '../../src/practice/output-difference.ts';

test('reports the first differing line after normalizing Windows newlines', () => {
    assert.deepEqual(findOutputDifference('READY\r\nOnline\r\nDone', 'READY\nOffline\nDone'), {
        line: 2,
        hints: [],
    });
});

test('identifies an extra space in the actual line', () => {
    assert.deepEqual(findOutputDifference('READY', 'READY '), {
        line: 1,
        hints: ['extra-space'],
    });
});

test('identifies a case-only difference', () => {
    assert.deepEqual(findOutputDifference('READY', 'Ready'), {
        line: 1,
        hints: ['case'],
    });
});

test('reports both spacing and case when both differ', () => {
    assert.deepEqual(findOutputDifference('READY now', 'Ready  now'), {
        line: 1,
        hints: ['case', 'extra-space'],
    });
});

test('returns no difference for identical output', () => {
    assert.equal(findOutputDifference('READY\n', 'READY\n'), null);
});
