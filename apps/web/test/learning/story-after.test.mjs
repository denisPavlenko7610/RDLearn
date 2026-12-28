import assert from 'node:assert/strict';
import {test} from 'node:test';
import {getExerciseAfter, getRequestOffer, getStoryAfter} from '../../src/learning/story/story-after.ts';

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

test('a character answers every time their program works', () => {
    const request = {programId: 'repair-bill', speaker: 'ren', mood: 'worried', text: 'Нужна смета.', after: {mood: 'happy', text: 'Сошлось.'}, again: {mood: 'proud', text: 'И снова сошлось.'}};
    const exercise = {request, lesson: {after: line}};
    assert.deepEqual(getExerciseAfter(exercise, award(0), true), {speaker: 'ren', mood: 'happy', text: 'Сошлось.'});
    const repeated = {exercise: 0, lesson: 0, module: 0};
    assert.deepEqual(getExerciseAfter(exercise, repeated, true), {speaker: 'ren', mood: 'proud', text: 'И снова сошлось.'});
    assert.equal(getExerciseAfter(exercise, undefined, true), undefined);
    assert.equal(getExerciseAfter(exercise, award(0), false), undefined);
    assert.equal(getExerciseAfter({lesson: {after: line}}, award(5), true), line);
});

test('a program is offered only when the lesson is completed', () => {
    const offer = {id: 'cs-ex-047', title: 'Смета', speaker: 'ren'};
    const exercise = {lesson: {requests: [offer]}};
    assert.equal(getRequestOffer(exercise, award(5), true), offer);
    assert.equal(getRequestOffer(exercise, award(0), true), undefined);
    assert.equal(getRequestOffer(exercise, award(5), false), undefined);
});
