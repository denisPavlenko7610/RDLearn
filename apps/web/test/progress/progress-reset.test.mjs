import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {resetProgress} from '../../src/infrastructure/progress/progress-reset.ts';

async function createDatabase(t) {
    const database = new ProgressDatabase(`rdlearn-reset-test-${crypto.randomUUID()}`);
    t.after(() => database.delete());

    await Promise.all([
        database.lessonProgress.add({lessonId: 'lesson', contentRevision: 1, lastOpenedAt: 10}),
        database.exerciseProgress.add({exerciseId: 'exercise', contentRevision: 1, attempts: 1, solutionViewed: false}),
        database.exerciseAttempts.add({
            requestId: 'attempt',
            exerciseId: 'exercise',
            contentRevision: 1,
            recordedAt: 10,
            status: 'failed-tests',
        }),
        database.drafts.add({exerciseId: 'exercise', contentRevision: 1, source: 'code', updatedAt: 10}),
        database.bookmarks.add({targetType: 'lesson', targetId: 'lesson', createdAt: 10}),
        database.settings.add({key: 'theme', value: 'dark'}),
        database.achievementEvents.add({type: 'first-launch', objectId: 'app', occurredAt: 10}),
        database.metadata.add({key: 'migration', value: 1}),
        database.questionReviews.add({questionId: 'cs-q-001', step: 1, reviewedAt: 10}),
    ]);

    return database;
}

test('cancelled reset leaves all progress stores unchanged', async t => {
    const database = await createDatabase(t);
    let confirmationMessage;

    const reset = await resetProgress(database, message => {
        confirmationMessage = message;
        return false;
    });

    assert.equal(reset, false);
    assert.match(confirmationMessage, /нельзя отменить/);
    assert.deepEqual(
        await Promise.all([
            database.lessonProgress.count(),
            database.exerciseProgress.count(),
            database.exerciseAttempts.count(),
            database.drafts.count(),
            database.bookmarks.count(),
            database.settings.count(),
            database.achievementEvents.count(),
            database.metadata.count(),
            database.questionReviews.count(),
        ]),
        [1, 1, 1, 1, 1, 1, 1, 1, 1],
    );
});

test('confirmed reset clears every store and keeps the database usable', async t => {
    const database = await createDatabase(t);

    const reset = await resetProgress(database, () => true);

    assert.equal(reset, true);
    assert.deepEqual(
        await Promise.all([
            database.lessonProgress.count(),
            database.exerciseProgress.count(),
            database.exerciseAttempts.count(),
            database.drafts.count(),
            database.bookmarks.count(),
            database.settings.count(),
            database.achievementEvents.count(),
            database.metadata.count(),
            database.questionReviews.count(),
        ]),
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
    );

    await database.settings.add({key: 'theme', value: 'light'});
    assert.equal(await database.settings.count(), 1);
});
