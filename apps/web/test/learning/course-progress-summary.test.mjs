import assert from 'node:assert/strict';
import {test} from 'node:test';
import {hasUpdatedRequiredExercises} from '../../src/learning/courses/course-progress.ts';
import {messages} from '../../src/locales/index.ts';

test('a revised required exercise triggers the course progress explanation', () => {
    assert.equal(hasUpdatedRequiredExercises({updatedRequiredExerciseIds: new Set(['exercise-1'])}), true);
    assert.match(messages.course.revisionProgressNotice, /Процент пересчитан/);
    assert.match(messages.course.revisionProgressNotice, /обязательных заданий обновилась/);
});

test('no course progress explanation is triggered without a revised required exercise', () => {
    assert.equal(hasUpdatedRequiredExercises({updatedRequiredExerciseIds: new Set()}), false);
    assert.equal(hasUpdatedRequiredExercises(undefined), false);
});