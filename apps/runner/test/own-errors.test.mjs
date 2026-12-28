import assert from 'node:assert/strict';
import {test} from 'node:test';
import {findOwnErrors} from '../src/workers/own-errors.ts';

const source = 'class Robot\n{\n    public int Power;';
const offset = 60;
const error = (id, start, message = '') => ({id, message, location: {start}});
const unused = () => assert.fail('the code must not be compiled again');

test('keeps errors inside the learner code and a missing Main', async () => {
    const errors = [error('CS0103', offset + 3), error('CS5001', 0)];
    assert.deepEqual(await findOwnErrors(errors, source, offset, unused), {errors, offset});
});

test('replaces errors of our code with those of the learner code alone', async () => {
    const braceExpected = error('CS1513', 20 + source.length);
    const errors = [error('CS0246', 25), error('CS5001', 0), error('CS1513', 2_000)];
    const noWrite = error('CS0117', 30, "'Console' does not contain a definition for 'Write'");
    const alone = async () => ({errors: [braceExpected, noWrite, error('CS5001', 0)], offset: 20});
    assert.deepEqual(await findOwnErrors(errors, source, offset, alone), {errors: [braceExpected], offset: 20});
});

test('keeps errors of the check code when the learner code is fine alone', async () => {
    const errors = [error('CS0103', offset + source.length + 100)];
    const alone = async () => ({errors: [error('CS5001', 0)], offset: 20});
    assert.deepEqual(await findOwnErrors(errors, source, offset, alone), {errors, offset});
});
