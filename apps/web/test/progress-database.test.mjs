import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../src/infrastructure/progress/database.ts';

test('creates the version 2 stores with stable keys and query indexes', async (t) => {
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
    };

    assert.equal(database.verno, 2);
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

test('reopening preserves stable IDs and duplicate achievement events are rejected', async (t) => {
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
