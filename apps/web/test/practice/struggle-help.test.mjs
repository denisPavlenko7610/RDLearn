import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isStruggleFailureStatus, nextStruggleHelpStep} from '../../src/practice/struggle-help.ts';

test('only unsuccessful program checks count toward help; successful runs and environment states do not', () => {
    for (const status of ['failed-tests', 'compile-error', 'runtime-error', 'timeout']) {
        assert.equal(isStruggleFailureStatus({status}), true, status);
    }
    for (const status of ['passed', 'success', 'input-changed', 'cancelled']) {
        assert.equal(isStruggleFailureStatus({status}), false, status);
    }
    assert.equal(isStruggleFailureStatus({status: 'runtime-error', environmentFailure: true}), false);
});

test('guided help advances one deliberate step at a time and stays at the retry step', () => {
    let step = 'goal';
    const seen = [step];
    for (let index = 0; index < 4; index += 1) {
        step = nextStruggleHelpStep(step);
        seen.push(step);
    }
    assert.deepEqual(seen, ['goal', 'diagnosis', 'hint', 'retry', 'retry']);
});
