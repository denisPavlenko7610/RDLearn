import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {mergeProgressRecords} from '../../src/infrastructure/progress/progress-import-merge.ts';
import {loadLessonCheck, markExerciseHintsViewed, saveLessonCheck} from '../../src/learning/lessons/lesson-progress.ts';

const lesson = {
    id: 'cs-lesson-001',
    revision: 1,
    exercises: [
        {id: 'a', revision: 1},
        {id: 'b', revision: 1},
    ],
};
const otherLesson = {id: 'cs-lesson-002', revision: 1, exercises: [{id: 'c', revision: 1}]};
const module = {id: 'm1', exercises: [...lesson.exercises, ...otherLesson.exercises]};

function open(t) {
    const database = new ProgressDatabase(`rdlearn-lesson-completion-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    return database;
}

function check(database, id, owner = lesson, status = 'passed') {
    const exercise = {id, revision: 1, difficulty: 'easy', module, lesson: owner};
    const attempt = {
        requestId: crypto.randomUUID(),
        exerciseId: id,
        contentRevision: 1,
        recordedAt: Date.now(),
        status,
        testResult: {passedTests: status === 'passed' ? 1 : 0, totalTests: 1},
    };
    return saveLessonCheck(database, exercise, attempt, '');
}

const totalXp = async database =>
    (await database.achievementEvents.toArray()).reduce((total, event) => total + (event.xp ?? 0), 0);

test('loads persisted hint views separately from solution views', async t => {
    const database = open(t);
    const exercise = {id: 'hinted-exercise', revision: 2};
    await markExerciseHintsViewed(database, exercise, 2);

    assert.deepEqual(await loadLessonCheck(database, exercise), {
        latest: undefined,
        xp: 0,
        attempts: 0,
        solutionViewed: false,
        hintsViewed: 2,
    });
});

test('awards the lesson once, only after all of its exercises pass', async t => {
    const database = open(t);

    assert.deepEqual((await check(database, 'a')).awarded, {exercise: 10, lesson: 0, module: 0});
    assert.equal((await check(database, 'b', lesson, 'failed-tests')).awarded.lesson, 0);
    assert.equal((await database.lessonProgress.get(lesson.id))?.completedAt, undefined);

    assert.deepEqual((await check(database, 'b')).awarded, {exercise: 10, lesson: 5, module: 0});
    assert.notEqual((await database.lessonProgress.get(lesson.id))?.completedAt, undefined);

    assert.deepEqual((await check(database, 'b')).awarded, {exercise: 0, lesson: 0, module: 0});
    assert.equal(await totalXp(database), 25);
});

test('awards the module with its last lesson and merging the same copy adds nothing', async t => {
    const database = open(t);
    await check(database, 'a');
    await check(database, 'b');

    assert.deepEqual((await check(database, 'c', otherLesson)).awarded, {exercise: 10, lesson: 5, module: 50});
    assert.equal(await totalXp(database), 90);

    const records = Object.fromEntries(
        await Promise.all(database.tables.map(async table => [table.name, await table.toArray()])),
    );
    const merged = mergeProgressRecords(records, structuredClone(records), 'keep-local');
    assert.equal(
        merged.achievementEvents.reduce((total, event) => total + (event.xp ?? 0), 0),
        90,
    );
});
