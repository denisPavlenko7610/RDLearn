import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../src/infrastructure/progress/database.ts';
import {createProgressExport} from '../src/infrastructure/progress/progress-export.ts';

test('exports every local progress store in a versioned JSON-compatible snapshot', async t => {
    const database = new ProgressDatabase(`rdlearn-export-test-${crypto.randomUUID()}`);
    t.after(() => database.delete());

    await database.lessonProgress.add({lessonId: 'lesson-1', contentRevision: 2, lastOpenedAt: 100});
    await database.exerciseProgress.add({
        exerciseId: 'exercise-1',
        contentRevision: 3,
        attempts: 2,
        solutionViewed: false,
    });
    await database.exerciseAttempts.add({
        requestId: 'attempt-1',
        exerciseId: 'exercise-1',
        contentRevision: 3,
        recordedAt: 200,
        status: 'failed-tests',
    });
    await database.drafts.add({
        exerciseId: 'exercise-1',
        contentRevision: 3,
        source: 'class Program {}',
        updatedAt: 300,
    });
    await database.bookmarks.add({targetType: 'lesson', targetId: 'lesson-1', createdAt: 400});
    await database.settings.add({key: 'theme', value: 'dark'});
    await database.achievementEvents.add({type: 'first-run', objectId: 'app', occurredAt: 500});
    await database.metadata.add({key: 'last-export', value: 600});

    const exported = await createProgressExport(database, '2026-12-20T12:00:00.000Z');

    assert.deepEqual(exported, {
        schemaVersion: 1,
        exportedAt: '2026-12-20T12:00:00.000Z',
        records: {
            lessonProgress: [{lessonId: 'lesson-1', contentRevision: 2, lastOpenedAt: 100}],
            exerciseProgress: [{exerciseId: 'exercise-1', contentRevision: 3, attempts: 2, solutionViewed: false}],
            exerciseAttempts: [
                {
                    requestId: 'attempt-1',
                    exerciseId: 'exercise-1',
                    contentRevision: 3,
                    recordedAt: 200,
                    status: 'failed-tests',
                },
            ],
            drafts: [{exerciseId: 'exercise-1', contentRevision: 3, source: 'class Program {}', updatedAt: 300}],
            bookmarks: [{targetType: 'lesson', targetId: 'lesson-1', createdAt: 400}],
            settings: [{key: 'theme', value: 'dark'}],
            achievementEvents: [{type: 'first-run', objectId: 'app', occurredAt: 500}],
            metadata: [{key: 'last-export', value: 600}],
        },
    });
    assert.deepEqual(JSON.parse(JSON.stringify(exported)), exported);
});

test('exports empty stores as empty arrays', async t => {
    const database = new ProgressDatabase(`rdlearn-export-empty-${crypto.randomUUID()}`);
    t.after(() => database.delete());

    const {schemaVersion, records} = await createProgressExport(database, '2026-12-20T12:00:00.000Z');

    assert.equal(schemaVersion, 1);
    assert.ok(Object.values(records).every(store => Array.isArray(store) && store.length === 0));
});
