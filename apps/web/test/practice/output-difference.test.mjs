import assert from 'node:assert/strict';
import {test} from 'node:test';
import {displayOutputLines, findOutputDifference} from '../../src/practice/output-difference.ts';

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

test('marks the first differing line and reveals spaces only after a request', () => {
    const difference = findOutputDifference('READY now\there\nDone', 'READY  now\there\nDone');
    assert.deepEqual(displayOutputLines('READY  now\there\nDone', difference?.line), [
        {text: 'READY  now\there', different: true},
        {text: 'Done', different: false},
    ]);
    assert.deepEqual(displayOutputLines('READY  now\there\nDone', difference?.line, undefined, true), [
        {text: 'READY··now→here', different: true},
        {text: 'Done', different: false},
    ]);
});

test('marks the expected missing line without inventing output for the program', () => {
    const difference = findOutputDifference('READY\nOnline', 'READY');
    assert.deepEqual(difference, {line: 2, hints: []});
    assert.deepEqual(displayOutputLines('READY\nOnline', difference?.line), [
        {text: 'READY', different: false},
        {text: 'Online', different: true},
    ]);
    assert.deepEqual(displayOutputLines('READY', difference?.line), [{text: 'READY', different: false}]);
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
