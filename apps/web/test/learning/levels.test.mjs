import assert from 'node:assert/strict';
import {test} from 'node:test';
import {selfCreditCourseId} from '../../src/learning/catalog/direction-progress.ts';
import {buildLadder, findLock} from '../../src/learning/courses/levels.ts';
import {findNextStep} from '../../src/learning/journey/next-step.ts';

const exercise = id => ({id, title: id, revision: 1, language: 'csharp', difficulty: 'easy'});
const course = (id, exerciseIds, extra = {}) => ({
    id,
    title: id,
    description: id,
    modules: [
        {
            id: id + '-m',
            title: id,
            lessons: exerciseIds.map(exerciseId => ({
                id: 'lesson-' + exerciseId,
                slug: exerciseId,
                title: 'Lesson ' + exerciseId,
                exercises: [exercise(exerciseId)],
            })),
        },
    ],
    snippets: [],
    ...extra,
});
const basic = course('basic', ['b1', 'b2'], {
    nextLevel: {title: 'Уверенный код', lessonTitle: 'Lesson j1', href: '/learn/junior/j1'},
});
const packages = new Map(
    [basic, course('junior', ['j1', 'j2']), course('middle', ['m1'])].map(item => [item.id, item]),
);
const ladder = {
    id: 'csharp',
    title: 'C#',
    levels: [
        {title: 'Основы', courseId: 'basic'},
        {title: 'Уверенный код', courseId: 'junior'},
        {title: 'Глубокое понимание', courseId: 'middle'},
        {title: 'Инженерные решения', description: 'later'},
    ],
};
const solved = id => ({
    exerciseId: id,
    contentRevision: 1,
    completedRevision: 1,
    completionSource: 'checked',
    attempts: 1,
    solutionViewed: false,
    completedAt: 1,
});
const progress = (...ids) => ({lessons: [], exercises: ids.map(solved), drafts: []});
const states = view => view.levels.map(({state}) => state);

test('only the first level is open at the start', () => {
    const view = buildLadder(ladder, packages, progress());
    assert.deepEqual(states(view), ['open', 'locked', 'locked', 'soon']);
    assert.equal(view.percentage, 0);
    assert.equal(findLock(view, 'basic'), undefined);
    assert.equal(findLock(view, 'junior').courseId, 'basic');
    assert.equal(findLock(view, 'middle').courseId, 'junior');
});

test('a finished level opens the next one and counts in the total', () => {
    const partial = buildLadder(ladder, packages, progress('b1'));
    assert.deepEqual(states(partial), ['open', 'locked', 'locked', 'soon']);
    const view = buildLadder(ladder, packages, progress('b1', 'b2'));
    assert.deepEqual(states(view), ['done', 'open', 'locked', 'soon']);
    assert.equal(view.percentage, 40);
});

test('own work keeps a level open and a skipped level opens the next', () => {
    assert.deepEqual(states(buildLadder(ladder, packages, progress('j1'))), ['open', 'open', 'locked', 'soon']);
    const skipped = new Set(['course-credit/self/basic/1'].map(selfCreditCourseId));
    assert.deepEqual(states(buildLadder(ladder, packages, progress(), skipped)), ['open', 'open', 'locked', 'soon']);
});

test('the step after the last lesson leads to the next level', () => {
    assert.deepEqual(findNextStep(basic, progress('b1', 'b2')), {
        kind: 'lesson',
        href: '/learn/junior/j1',
        title: 'Lesson j1',
        reason: 'next-level',
    });
    assert.equal(findNextStep(packages.get('middle'), progress('m1')).reason, 'course-complete');
});

test('modules of one course may be different levels, all open together', () => {
    const module = (id, exerciseId) => ({...course(id, [exerciseId]).modules[0], id});
    const long = {...course('long', []), modules: [module('first', 'l1'), module('second', 'l2')]};
    const view = answers =>
        buildLadder(
            {
                id: 'long',
                title: 'Long',
                levels: [
                    {title: 'Основы', courseId: 'long', modules: ['first']},
                    {title: 'Уверенный код', courseId: 'long', modules: ['second']},
                    {title: 'Глубокое понимание'},
                    {title: 'Инженерные решения', courseId: 'middle'},
                ],
            },
            new Map([['long', long], ['middle', packages.get('middle')]]),
            answers,
        );
    assert.deepEqual(states(view(progress())), ['open', 'open', 'soon', 'locked']);
    assert.equal(view(progress()).levels[1].href, '/learn/long#second');
    assert.equal(findLock(view(progress()), 'middle').number, 2);
    assert.equal(findLock(view(progress()), 'long'), undefined);
    // A planned level does not close the ready one after it.
    assert.deepEqual(states(view(progress('l1', 'l2'))), ['done', 'done', 'soon', 'open']);
});
