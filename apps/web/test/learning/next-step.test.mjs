import assert from 'node:assert/strict';
import {test} from 'node:test';
import {findActiveCourse, findNextStep, findStepModule} from '../../src/learning/journey/next-step.ts';
import {messages} from '../../src/locales/index.ts';

const exercise = (id, extra = {}) => ({
    id,
    title: 'Задание ' + id,
    revision: 1,
    language: 'csharp',
    difficulty: 'easy',
    ...extra,
});
const lesson = (number, exercises) => ({
    id: 'l' + number,
    slug: 'lesson-' + number,
    title: 'Урок ' + number,
    exercises,
});
const course = {
    schemaVersion: 1,
    id: 'csharp-basic',
    title: 'C# с нуля',
    description: '',
    availability: 'preview',
    modules: [
        {
            id: 'm1',
            title: 'Модуль 1',
            lessons: [
                lesson(1, [exercise('1a'), exercise('1b', {difficulty: 'medium'})]),
                lesson(2, [exercise('2a'), exercise('2b')]),
            ],
        },
        {id: 'm2', title: 'Модуль 2', lessons: [lesson(3, [exercise('3a')]), lesson(4, [exercise('4a')])]},
    ],
};

const opened = (lessonId, lastOpenedAt) => ({lessonId, contentRevision: 1, lastOpenedAt});
const solved = (exerciseId, completedAt, completedRevision = 1) => ({
    exerciseId,
    contentRevision: completedRevision,
    attempts: 1,
    solutionViewed: false,
    completedAt,
    completedRevision,
    completionSource: 'checked',
});
const failed = exerciseId => ({exerciseId, contentRevision: 1, attempts: 1, solutionViewed: false});
const progress = (lessons = [], exercises = [], drafts = []) => ({lessons, exercises, drafts});
const next = (...records) => {
    const step = findNextStep(course, progress(...records));
    return step && [step.reason, step.href];
};

test('a newcomer starts with the first lesson', () => {
    assert.deepEqual(next(), ['first-lesson', '/learn/csharp-basic/lesson-1']);
});

test('records of removed content do not change the start', () => {
    assert.deepEqual(next([opened('removed', 9)], [solved('removed', 9)], [{exerciseId: 'removed', updatedAt: 9}]), [
        'first-lesson',
        '/learn/csharp-basic/lesson-1',
    ]);
});

test('inside a lesson the next step is its first unsolved exercise', () => {
    assert.deepEqual(next([opened('l1', 10)]), ['next-exercise', '/practice/1a']);
    assert.deepEqual(next([opened('l1', 10)], [solved('1a', 20)]), ['next-exercise', '/practice/1b']);
});

test('a started exercise goes before an untouched one', () => {
    assert.deepEqual(next([opened('l1', 10)], [failed('1b')]), ['unfinished-exercise', '/practice/1b']);
    assert.deepEqual(next([opened('l1', 10)], [], [{exerciseId: '1b', updatedAt: 20}]), [
        'unfinished-exercise',
        '/practice/1b',
    ]);
});

test('an exercise started from the practice catalog makes its lesson current', () => {
    assert.deepEqual(next([opened('l1', 10)], [], [{exerciseId: '3a', updatedAt: 20}]), [
        'unfinished-exercise',
        '/practice/3a',
    ]);
});

test('a solved lesson leads to the next one instead of back into itself', () => {
    assert.deepEqual(next([opened('l1', 30)], [solved('1a', 10), solved('1b', 20)]), [
        'next-lesson',
        '/learn/csharp-basic/lesson-2',
    ]);
});

test('an exercise left behind waits until the current lesson is finished', () => {
    const lessons = [opened('l1', 10), opened('l2', 30)];
    const first = [solved('1a', 11), failed('1b')];
    assert.deepEqual(next(lessons, first), ['next-exercise', '/practice/2a']);
    assert.deepEqual(next(lessons, [...first, solved('2a', 40), solved('2b', 50)]), [
        'unfinished-exercise',
        '/practice/1b',
    ]);
});

test('a finished module leads to the next module', () => {
    const exercises = [solved('1a', 1), solved('1b', 2), solved('2a', 3), solved('2b', 4)];
    assert.deepEqual(next([opened('l1', 1), opened('l2', 3)], exercises), [
        'next-module',
        '/learn/csharp-basic/lesson-3',
    ]);
});

test('jumping ahead keeps moving forward and returns to skipped lessons at the end', () => {
    assert.deepEqual(next([opened('l3', 10)], [solved('3a', 20)]), ['next-lesson', '/learn/csharp-basic/lesson-4']);
    assert.deepEqual(next([opened('l3', 10), opened('l4', 30)], [solved('3a', 20), solved('4a', 40)]), [
        'skipped-lesson',
        '/learn/csharp-basic/lesson-1',
    ]);
});

test('a finished course leads to its page', () => {
    const exercises = ['1a', '1b', '2a', '2b', '3a', '4a'].map((id, index) => solved(id, index + 1));
    assert.deepEqual(next([opened('l4', 9)], exercises), ['course-complete', '/learn/csharp-basic']);
});

test('a course without lessons has no next step', () => {
    assert.equal(findNextStep({...course, modules: []}, progress()), null);
});

test('a new revision of a solved exercise does not send the learner back', () => {
    const updated = structuredClone(course);
    updated.modules[0].lessons[0].exercises[0].revision = 2;
    const step = findNextStep(updated, progress([opened('l1', 30)], [solved('1a', 10), solved('1b', 20)]));
    assert.equal(step?.href, '/learn/csharp-basic/lesson-2');
});

test('optional exercises do not hold the learner back', () => {
    const withOptional = structuredClone(course);
    withOptional.modules[0].lessons[0].exercises.push(exercise('1c', {difficulty: 'hard', optional: true}));
    const step = findNextStep(
        withOptional,
        progress([opened('l1', 30)], [solved('1a', 10), solved('1b', 20), failed('1c')]),
    );
    assert.equal(step?.href, '/learn/csharp-basic/lesson-2');
});

test('an exercise step tells how long it takes', () => {
    assert.equal(findNextStep(course, progress([opened('l1', 1)]))?.minutes, 4);
    assert.equal(findNextStep(course, progress([opened('l1', 1)], [solved('1a', 2)]))?.minutes, 7);
});

test('the active course is the one used last', () => {
    const other = {...course, id: 'other', modules: [{id: 'o', title: 'o', lessons: [{...lesson(9, [])}]}]};
    assert.equal(findActiveCourse([course, other], progress())?.id, 'csharp-basic');
    assert.equal(findActiveCourse([course, other], progress([opened('l1', 1), opened('l9', 2)]))?.id, 'other');
    assert.equal(findActiveCourse([], progress()), undefined);
});

test('every reason has an explanation and an action', () => {
    assert.deepEqual(Object.keys(messages.nextStep.reasons), Object.keys(messages.nextStep.actions));
});

test('the map shows the module of the next step with done and current lessons', () => {
    const progress = {lessons: [opened('l1', 1)], exercises: [solved('1a', 1), solved('1b', 2)], drafts: []};
    const step = findNextStep(course, progress);
    const module = findStepModule(course, step, progress);
    assert.equal(module.title, 'Модуль 1');
    assert.deepEqual(
        module.lessons.map(({done, current}) => [done, current]),
        [
            [true, false],
            [false, true],
        ],
    );
    assert.equal(findStepModule(course, {...step, href: '/learn/csharp-basic'}, progress), null);
});
