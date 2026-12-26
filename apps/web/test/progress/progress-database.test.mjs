import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';

test('creates the version 4 stores with stable keys and query indexes', async t => {
    const database = new ProgressDatabase(`rdlearn-schema-test-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    await database.open();

    const nativeDatabase = database.backendDB();
    const expected = {
        lessonProgress: {key: 'lessonId', indexes: ['lastOpenedAt']},
        exerciseProgress: {key: 'exerciseId', indexes: ['completedAt']},
        exerciseAttempts: {key: 'requestId', indexes: ['exerciseId']},
        drafts: {key: 'exerciseId', indexes: ['updatedAt']},
        bookmarks: {key: ['targetType', 'targetId'], indexes: ['createdAt']},
        settings: {key: 'key', indexes: []},
        achievementEvents: {key: ['type', 'objectId'], indexes: ['occurredAt']},
        metadata: {key: 'key', indexes: []},
        questionReviews: {key: 'questionId', indexes: []},
        moduleChecks: {key: ['courseId', 'moduleId'], indexes: []},
    };

    assert.equal(database.verno, 4);
    assert.deepEqual(Array.from(nativeDatabase.objectStoreNames).sort(), Object.keys(expected).sort());
    const transaction = nativeDatabase.transaction(Object.keys(expected));
    for (const [name, {key, indexes}] of Object.entries(expected)) {
        const store = transaction.objectStore(name);
        assert.deepEqual(store.keyPath, key, name);
        assert.deepEqual(Array.from(store.indexNames), indexes, name);
        for (const index of indexes) {
            assert.equal(store.index(index).keyPath, index, name);
        }
    }
});

test('reopening preserves stable IDs and duplicate achievement events are rejected', async t => {
    const database = new ProgressDatabase(`rdlearn-reopen-test-${crypto.randomUUID()}`);
    const reopened = new ProgressDatabase(database.name);
    t.after(async () => {
        reopened.close();
        await database.delete();
    });

    await database.lessonProgress.add({lessonId: 'cs-lesson-001', contentRevision: 1, lastOpenedAt: 2});
    await database.lessonProgress.add({lessonId: 'cs-lesson-002', contentRevision: 1, lastOpenedAt: 1});
    const event = {type: 'exercise-completed', objectId: 'cs-ex-001', occurredAt: 3, xp: 10};
    await database.achievementEvents.add(event);
    database.close();

    const latestLesson = await reopened.lessonProgress.orderBy('lastOpenedAt').last();
    assert.equal(latestLesson?.lessonId, 'cs-lesson-001');
    await assert.rejects(reopened.achievementEvents.add({...event, occurredAt: 4}), {name: 'ConstraintError'});
    assert.deepEqual(await reopened.achievementEvents.get([event.type, event.objectId]), event);
});

test('all progress stores persist after closing and reopening the database', async t => {
    const database = new ProgressDatabase(`rdlearn-all-stores-reopen-${crypto.randomUUID()}`);
    const reopened = new ProgressDatabase(database.name);
    t.after(async () => {
        reopened.close();
        await database.delete();
    });

    const records = {
        lessonProgress: {lessonId: 'cs-lesson-001', contentRevision: 1, lastOpenedAt: 10, completedAt: 20},
        exerciseProgress: {
            exerciseId: 'cs-ex-001',
            contentRevision: 1,
            attempts: 2,
            solutionViewed: true,
            completedAt: 30,
            completedRevision: 1,
            completionSource: 'checked',
            bestResult: {passedTests: 3, totalTests: 3},
        },
        exerciseAttempts: {
            requestId: 'attempt-001',
            exerciseId: 'cs-ex-001',
            contentRevision: 1,
            recordedAt: 25,
            status: 'passed',
            testResult: {passedTests: 3, totalTests: 3},
        },
        drafts: {exerciseId: 'cs-ex-001', contentRevision: 1, source: 'return 42;', updatedAt: 26},
        bookmarks: {targetType: 'lesson', targetId: 'cs-lesson-001', createdAt: 11},
        settings: {key: 'theme', value: 'dark'},
        achievementEvents: {type: 'exercise-completed', objectId: 'cs-ex-001', occurredAt: 30, xp: 10},
        metadata: {key: 'last-opened-course', value: 'csharp-basic'},
        questionReviews: {questionId: 'cs-q-001', step: 1, reviewedAt: 40},
    };

    await Promise.all(Object.entries(records).map(([store, record]) => database[store].add(record)));
    database.close();

    const persistedRecords = await Promise.all([
        reopened.lessonProgress.get('cs-lesson-001'),
        reopened.exerciseProgress.get('cs-ex-001'),
        reopened.exerciseAttempts.get('attempt-001'),
        reopened.drafts.get('cs-ex-001'),
        reopened.bookmarks.get(['lesson', 'cs-lesson-001']),
        reopened.settings.get('theme'),
        reopened.achievementEvents.get(['exercise-completed', 'cs-ex-001']),
        reopened.metadata.get('last-opened-course'),
        reopened.questionReviews.get('cs-q-001'),
    ]);

    assert.deepEqual(persistedRecords, Object.values(records));
});
