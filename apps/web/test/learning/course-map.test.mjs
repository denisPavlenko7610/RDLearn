import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buildCourseMap} from '../../src/learning/courses/course-map.ts';
import {findNextStep} from '../../src/learning/journey/next-step.ts';
import {messages} from '../../src/locales/index.ts';

const lesson = (number, minutes = 15) => ({
    id: 'l' + number,
    slug: 'lesson-' + number,
    title: 'Урок ' + number,
    minutes,
    exercises: [{id: 'e' + number, title: '', revision: 2, language: 'csharp', difficulty: 'easy'}],
});
const course = {
    schemaVersion: 1,
    id: 'c',
    title: '',
    description: '',
    availability: 'preview',
    modules: [
        {id: 'm1', title: 'М1', lessons: [lesson(1), lesson(2, 20)]},
        {id: 'm2', title: 'М2', moreSoon: true, lessons: [lesson(3)]},
        {id: 'm3', title: 'М3', comingSoon: true, lessons: []},
    ],
    snippets: [],
};
const solved = (number, completedRevision = 2) => ({
    exerciseId: 'e' + number,
    contentRevision: completedRevision,
    attempts: 1,
    solutionViewed: false,
    completedAt: number,
    completedRevision,
});
const map = (...exercises) => {
    const progress = {lessons: [], exercises, drafts: []};
    return buildCourseMap(course, progress, findNextStep(course, progress));
};
const states = districts => districts.map(({state}) => state);

test('a newcomer is at the first lesson and unfinished modules are marked', () => {
    const districts = map();
    assert.deepEqual(states(districts), ['now', 'ahead', 'soon']);
    assert.deepEqual(
        districts.flatMap(({lessons}) => lessons.map(({here}) => here)),
        [true, false, false],
    );
    assert.deepEqual(
        districts.map(({minutes}) => minutes),
        [35, 15, undefined],
    );
});

test('the place moves to the lesson that holds the next exercise', () => {
    const [first] = map(solved(1));
    assert.equal(first.doneCount, 1);
    assert.deepEqual(
        first.lessons.map(({done, here}) => [done, here]),
        [
            [true, false],
            [false, true],
        ],
    );
});

test('a module with unwritten lessons never claims to be finished', () => {
    assert.deepEqual(states(map(solved(1), solved(2))), ['done', 'now', 'soon']);
    assert.deepEqual(states(map(solved(1), solved(2), solved(3))), ['done', 'caught-up', 'soon']);
});

test('an exercise solved in an older revision keeps the lesson done and is marked', () => {
    const [{lessons}] = map(solved(1, 1));
    assert.deepEqual([lessons[0].done, lessons[0].updated, lessons[0].solvedCount], [true, true, 0]);
});

test('without progress no place is invented', () => {
    assert.deepEqual(states(buildCourseMap(course)), ['ahead', 'ahead', 'soon']);
});

test('duration is readable for a lesson and a module', () => {
    assert.equal(messages.course.duration(15), 'около 15 минут');
    assert.equal(messages.course.duration(60), 'около 1 ч');
    assert.equal(messages.course.duration(75), 'около 1 ч 15 мин');
});
