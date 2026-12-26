import assert from 'node:assert/strict';
import {test} from 'node:test';
import {getStoryAfter} from '../../src/learning/story/story-after.ts';

const line = {speaker: 'mira', mood: 'happy', text: 'Есть ответ!'};
const award = lesson => ({exercise: 10, lesson, module: 0});

test('the line appears only with the check that completes the lesson', () => {
    assert.equal(getStoryAfter(line, award(5), true), line);
    assert.equal(getStoryAfter(line, award(0), true), undefined);
    assert.equal(getStoryAfter(line, undefined, true), undefined);
});

test('the line is absent when the story is off or the lesson has none', () => {
    assert.equal(getStoryAfter(line, award(5), false), undefined);
    assert.equal(getStoryAfter(undefined, award(5), true), undefined);
});
