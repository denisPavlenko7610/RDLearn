import assert from 'node:assert/strict';
import test from 'node:test';
import {
    draftId,
    exerciseInLanguage,
    exerciseOfDraft,
    lessonInLanguage,
    listLessonLanguages,
} from '../../src/learning/content/course-language.ts';

test('a lesson and its exercise open in the chosen language and stay as written without a version', () => {
    const lesson = {markdown: 'C#', language: 'csharp', languages: {python: 'Python'}};
    assert.deepEqual(listLessonLanguages(lesson), ['csharp', 'python']);
    assert.equal(lessonInLanguage(lesson, 'python').markdown, 'Python');
    assert.equal(lessonInLanguage(lesson, 'cpp'), lesson);
    assert.equal(lessonInLanguage(lesson, null), lesson);

    const exercise = {id: 'ex-1', language: 'csharp', starterCode: 'a', languages: {python: {starterCode: 'b'}}};
    assert.equal(exerciseInLanguage(exercise, 'python').starterCode, 'b');
    assert.equal(exerciseInLanguage(exercise, 'cpp'), exercise);
});

test('every language of an exercise has its own draft', () => {
    assert.equal(draftId({id: 'ex-1', language: 'csharp'}, 'csharp'), 'ex-1');
    assert.equal(draftId({id: 'ex-1', language: 'python'}, 'csharp'), 'ex-1@python');
    assert.equal(exerciseOfDraft('ex-1@python'), 'ex-1');
});
