import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {mergeProgressRecords} from '../../src/infrastructure/progress/progress-import-merge.ts';
import {calculateCourseProgress} from '../../src/learning/courses/course-progress.ts';
import {buildCourseMap} from '../../src/learning/courses/course-map.ts';
import {findKnownModules, planModuleCheck, saveModuleCheck} from '../../src/learning/review/module-check.ts';
import {findNextStep, loadNextStepProgress} from '../../src/learning/journey/next-step.ts';

const exercise = (id, extra = {}) => ({id, title: id, revision: 2, language: 'csharp', difficulty: 'easy', ...extra});
const lesson = (number, questionCount) => ({
    id: 'l' + number,
    slug: 'lesson-' + number,
    title: 'Урок ' + number,
    exercises: [exercise(number + 'a'), exercise(number + 'x', {optional: true})],
    questionIds: Array.from({length: questionCount}, (_, index) => `q${number}-${index}`),
});
const course = {
    id: 'c',
    title: 'Курс',
    modules: [
        {id: 'm1', title: 'Первый', lessons: [lesson(1, 4), lesson(2, 2)]},
        {id: 'm2', title: 'Второй', lessons: [lesson(3, 1)]},
    ],
};
const check = (extra = {}) => ({
    courseId: 'c',
    moduleId: 'm1',
    exerciseId: '2a',
    exerciseRevision: 2,
    passed: true,
    updatedAt: 1,
    ...extra,
});
const solved = (revision = 2) => ({
    exerciseId: '2a',
    contentRevision: revision,
    attempts: 1,
    solutionViewed: false,
    completedAt: 10,
    completedRevision: revision,
});

test('a check takes five questions from the lessons in turn and the last required exercise', () => {
    const plan = planModuleCheck(course.modules[0]);
    assert.deepEqual(
        plan.questions.map(({id}) => id),
        ['q1-0', 'q1-1', 'q1-2', 'q2-0', 'q2-1'],
    );
    assert.equal(plan.exercise.id, '2a');
    assert.equal(planModuleCheck(course.modules[1]), null);
});

test('a module is known only with passed questions and the solved exercise', () => {
    assert.equal(findKnownModules([check()], []).size, 0);
    assert.equal(findKnownModules([check()], [solved(1)]).size, 0);
    assert.equal(findKnownModules([check({passed: false})], [solved()]).size, 0);
    assert.deepEqual([...findKnownModules([check()], [solved()])], ['c/m1']);
});

test('a known module moves the next step but adds nothing to the percentage', () => {
    const progress = {lessons: [], exercises: [solved()], drafts: []};
    const known = {...progress, checks: [check()]};
    const step = records => [findNextStep(course, records).reason, findNextStep(course, records).href];

    assert.deepEqual(step(progress), ['next-lesson', '/learn/c/lesson-3']);
    assert.deepEqual(step(known), ['after-known', '/learn/c/lesson-3']);
    // Once the rest is done, the lessons of the known module are not offered as skipped ones.
    const third = {...solved(), exerciseId: '3a', completedAt: 20};
    assert.deepEqual(step({...progress, exercises: [solved(), third]}), ['skipped-lesson', '/learn/c/lesson-1']);
    assert.equal(step({...known, exercises: [solved(), third]})[0], 'course-complete');
    assert.equal(buildCourseMap(course, known)[0].state, 'known');
    // Lesson 2 has one required exercise, and it is really solved; lesson 1 is not counted.
    assert.equal(buildCourseMap(course, known)[0].doneCount, 1);
    // Only the really solved exercise counts.
    assert.equal(calculateCourseProgress(course, progress.exercises).completedCount, 1);
});

test('the mark is saved, can be removed and stays removed after a merge', async t => {
    const database = new ProgressDatabase(`rdlearn-check-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    await database.exerciseProgress.put(solved());
    const known = async () => {
        const {checks, exercises} = await loadNextStepProgress(database);
        return findKnownModules(checks, exercises).size;
    };

    await saveModuleCheck(database, 'c', 'm1', exercise('2a'), true, 1);
    assert.equal(await known(), 1);
    await saveModuleCheck(database, 'c', 'm1', exercise('2a'), false, 2);
    assert.equal(await known(), 0);

    const empty = {
        lessonProgress: [],
        exerciseProgress: [],
        exerciseAttempts: [],
        drafts: [],
        bookmarks: [],
        settings: [],
        achievementEvents: [],
        metadata: [],
        questionReviews: [],
        moduleChecks: [],
    };
    const merged = mergeProgressRecords(
        {...empty, moduleChecks: await database.moduleChecks.toArray()},
        {...empty, moduleChecks: [check()]},
        'keep-local',
    );
    assert.deepEqual(
        merged.moduleChecks.map(({passed}) => passed),
        [false],
    );
});
