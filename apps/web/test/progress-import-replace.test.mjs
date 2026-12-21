import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../src/infrastructure/progress/database.ts';
import {replaceProgressImport} from '../src/infrastructure/progress/progress-import-replace.ts';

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

test('replaces every progress store with the backup and recalculates XP', async t => {
    const database = new ProgressDatabase(`rdlearn-replace-test-${crypto.randomUUID()}`);
    t.after(() => database.delete());

    await Promise.all([
        database.lessonProgress.add({lessonId: 'old-lesson', contentRevision: 1, lastOpenedAt: 10}),
        database.exerciseProgress.add({
            exerciseId: 'old-exercise',
            contentRevision: 1,
            attempts: 1,
            solutionViewed: false,
        }),
        database.exerciseAttempts.add({
            requestId: 'old-attempt',
            exerciseId: 'old-exercise',
            contentRevision: 1,
            recordedAt: 10,
            status: 'failed-tests',
        }),
        database.drafts.add({exerciseId: 'old-exercise', contentRevision: 1, source: 'old', updatedAt: 10}),
        database.bookmarks.add({targetType: 'lesson', targetId: 'old-lesson', createdAt: 10}),
        database.settings.add({key: 'theme', value: 'dark'}),
        database.achievementEvents.add({type: 'old-achievement', objectId: 'old', occurredAt: 10, xp: 5}),
        database.metadata.add({key: 'old-metadata', value: true}),
    ]);

    const records = emptyRecords();
    records.lessonProgress = [{lessonId: 'new-lesson', contentRevision: 2, lastOpenedAt: 20}];
    records.exerciseProgress = [{exerciseId: 'new-exercise', contentRevision: 2, attempts: 0, solutionViewed: true}];
    records.drafts = [{exerciseId: 'new-exercise', contentRevision: 2, source: 'new', updatedAt: 20}];
    records.settings = [{key: 'theme', value: 'light'}];
    records.achievementEvents = [{type: 'exercise-completed', objectId: 'new-exercise', occurredAt: 20, xp: 20}];
    records.metadata = [{key: 'new-metadata', value: true}];

    const result = await replaceProgressImport(database, progressExport(records));

    assert.deepEqual(await database.lessonProgress.toArray(), records.lessonProgress);
    assert.deepEqual(await database.exerciseProgress.toArray(), records.exerciseProgress);
    assert.deepEqual(await database.exerciseAttempts.toArray(), []);
    assert.deepEqual(await database.drafts.toArray(), records.drafts);
    assert.deepEqual(await database.bookmarks.toArray(), []);
    assert.deepEqual(await database.settings.toArray(), records.settings);
    assert.deepEqual(await database.achievementEvents.toArray(), records.achievementEvents);
    assert.deepEqual(await database.metadata.toArray(), records.metadata);
    assert.equal(result.totalXp, 20);
});

test('rolls back cleared stores if replacing any store fails', async t => {
    const database = new ProgressDatabase(`rdlearn-replace-rollback-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    await database.lessonProgress.add({lessonId: 'local-lesson', contentRevision: 1, lastOpenedAt: 10});
    await database.bookmarks.add({targetType: 'lesson', targetId: 'local-lesson', createdAt: 10});
    database.bookmarks.hook('creating', () => {
        throw new Error('Storage unavailable');
    });

    const imported = emptyRecords();
    imported.lessonProgress = [{lessonId: 'file-lesson', contentRevision: 1, lastOpenedAt: 20}];
    imported.bookmarks = [{targetType: 'lesson', targetId: 'file-lesson', createdAt: 20}];

    await assert.rejects(replaceProgressImport(database, progressExport(imported)), /Storage unavailable/);
    assert.deepEqual(await database.lessonProgress.toArray(), [
        {lessonId: 'local-lesson', contentRevision: 1, lastOpenedAt: 10},
    ]);
    assert.deepEqual(await database.bookmarks.toArray(), [
        {targetType: 'lesson', targetId: 'local-lesson', createdAt: 10},
    ]);
});
