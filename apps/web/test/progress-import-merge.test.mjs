import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../src/infrastructure/progress/database.ts';
import {mergeProgressImport, mergeProgressRecords} from '../src/infrastructure/progress/progress-import-merge.ts';

function emptyRecords() {
    return {
        lessonProgress: [],
        exerciseProgress: [],
        exerciseAttempts: [],
        drafts: [],
        bookmarks: [],
        settings: [],
        achievementEvents: [],
        metadata: [],
    };
}

function progressExport(records) {
    return {schemaVersion: 1, exportedAt: '2026-12-20T12:00:00.000Z', records};
}

test('merges stores without losing completions or duplicating XP and preserves draft conflict choice', () => {
    const local = emptyRecords();
    local.lessonProgress = [{lessonId: 'lesson-1', contentRevision: 1, lastOpenedAt: 20, completedAt: 10}];
    local.exerciseProgress = [
        {
            exerciseId: 'exercise-1',
            contentRevision: 1,
            attempts: 2,
            solutionViewed: false,
            completedAt: 30,
            completedRevision: 1,
            completionSource: 'checked',
            bestResult: {passedTests: 2, totalTests: 3},
        },
    ];
    local.exerciseAttempts = [
        {requestId: 'attempt-1', exerciseId: 'exercise-1', contentRevision: 1, recordedAt: 100, status: 'timeout'},
    ];
    local.drafts = [{exerciseId: 'exercise-1', contentRevision: 1, source: 'local source', updatedAt: 200}];
    local.bookmarks = [{targetType: 'lesson', targetId: 'lesson-1', createdAt: 10}];
    local.settings = [{key: 'theme', value: 'dark'}];
    local.achievementEvents = [
        {type: 'exercise-completed', objectId: 'exercise-1', occurredAt: 30, xp: 20},
        {type: 'first-launch', objectId: 'app', occurredAt: 1},
    ];
    local.metadata = [{key: 'local-only', value: true}];

    const file = emptyRecords();
    file.lessonProgress = [
        {lessonId: 'lesson-1', contentRevision: 2, lastOpenedAt: 40},
        {lessonId: 'lesson-2', contentRevision: 1, lastOpenedAt: 50},
    ];
    file.exerciseProgress = [
        {
            exerciseId: 'exercise-1',
            contentRevision: 2,
            attempts: 2,
            solutionViewed: true,
            completedAt: 25,
            completedRevision: 2,
            completionSource: 'checked',
            bestResult: {passedTests: 3, totalTests: 3},
        },
    ];
    file.exerciseAttempts = [
        {requestId: 'attempt-1', exerciseId: 'exercise-1', contentRevision: 1, recordedAt: 90, status: 'timeout'},
        {requestId: 'attempt-2', exerciseId: 'exercise-1', contentRevision: 2, recordedAt: 110, status: 'timeout'},
    ];
    file.drafts = [{exerciseId: 'exercise-1', contentRevision: 2, source: 'backup source', updatedAt: 300}];
    file.bookmarks = [
        {targetType: 'lesson', targetId: 'lesson-1', createdAt: 20},
        {targetType: 'exercise', targetId: 'exercise-1', createdAt: 15},
    ];
    file.settings = [
        {key: 'theme', value: 'light'},
        {key: 'locale', value: 'ru'},
    ];
    file.achievementEvents = [
        {type: 'exercise-completed', objectId: 'exercise-1', occurredAt: 25, xp: 20},
        {type: 'exercise-completed', objectId: 'exercise-2', occurredAt: 40, xp: 10},
    ];
    file.metadata = [{key: 'file-only', value: true}];

    const keepLocal = mergeProgressRecords(local, file, 'keep-local');
    const useFile = mergeProgressRecords(local, file, 'use-file');

    assert.deepEqual(keepLocal.lessonProgress, [
        {lessonId: 'lesson-1', contentRevision: 2, lastOpenedAt: 40, completedAt: 10},
        {lessonId: 'lesson-2', contentRevision: 1, lastOpenedAt: 50},
    ]);
    assert.deepEqual(keepLocal.exerciseProgress[0], {
        exerciseId: 'exercise-1',
        contentRevision: 2,
        attempts: 2,
        solutionViewed: true,
        completedAt: 25,
        completedRevision: 2,
        completionSource: 'checked',
        bestResult: {passedTests: 3, totalTests: 3},
    });
    assert.equal(keepLocal.exerciseAttempts.length, 2);
    assert.equal(keepLocal.exerciseProgress[0].attempts, 2);
    assert.equal(keepLocal.drafts[0].source, 'local source');
    assert.equal(useFile.drafts[0].source, 'backup source');
    assert.equal(keepLocal.bookmarks.length, 2);
    assert.deepEqual(keepLocal.settings, [
        {key: 'theme', value: 'dark'},
        {key: 'locale', value: 'ru'},
    ]);
    assert.deepEqual(keepLocal.metadata, [
        {key: 'local-only', value: true},
        {key: 'file-only', value: true},
    ]);
    assert.equal(keepLocal.achievementEvents.length, 3);
    assert.equal(
        keepLocal.achievementEvents.reduce((total, event) => total + (event.xp ?? 0), 0),
        30,
    );
});

test('applies the merge atomically and reports XP recalculated from unique events', async t => {
    const database = new ProgressDatabase(`rdlearn-merge-test-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    await database.lessonProgress.add({lessonId: 'local-lesson', contentRevision: 1, lastOpenedAt: 10});

    const imported = emptyRecords();
    imported.lessonProgress = [{lessonId: 'file-lesson', contentRevision: 1, lastOpenedAt: 20}];
    imported.achievementEvents = [{type: 'exercise-completed', objectId: 'exercise-1', occurredAt: 30, xp: 20}];
    const result = await mergeProgressImport(database, progressExport(imported), 'keep-local');

    assert.equal(result.totalXp, 20);
    assert.deepEqual((await database.lessonProgress.toArray()).map(record => record.lessonId).sort(), [
        'file-lesson',
        'local-lesson',
    ]);
    assert.equal(await database.achievementEvents.count(), 1);
});

test('rolls back all stores when a merge write fails', async t => {
    const database = new ProgressDatabase(`rdlearn-merge-rollback-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    await database.lessonProgress.add({lessonId: 'local-lesson', contentRevision: 1, lastOpenedAt: 10});
    database.bookmarks.hook('creating', () => {
        throw new Error('Storage unavailable');
    });
    const imported = emptyRecords();
    imported.lessonProgress = [{lessonId: 'file-lesson', contentRevision: 1, lastOpenedAt: 20}];
    imported.bookmarks = [{targetType: 'lesson', targetId: 'file-lesson', createdAt: 30}];

    await assert.rejects(mergeProgressImport(database, progressExport(imported), 'keep-local'), /Storage unavailable/);
    assert.deepEqual(await database.lessonProgress.toArray(), [
        {lessonId: 'local-lesson', contentRevision: 1, lastOpenedAt: 10},
    ]);
    assert.equal(await database.bookmarks.count(), 0);
});
