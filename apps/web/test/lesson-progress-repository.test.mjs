import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../src/infrastructure/progress/database.ts';
import {LessonProgressRepository} from '../src/infrastructure/progress/lesson-progress-repository.ts';

test('opens a lesson and reads its progress after reconnecting to the database', async (t) => {
    const database = new ProgressDatabase(`rdlearn-lesson-read-${crypto.randomUUID()}`);
    const reopened = new ProgressDatabase(database.name);
    t.after(async () => {
        reopened.close();
        await database.delete();
    });

    const lessons = new LessonProgressRepository(database);
    const lessonId = 'cs-lesson-001';
    const expected = {lessonId, contentRevision: 1, lastOpenedAt: 1000};

    assert.equal(await lessons.get(lessonId), undefined);
    assert.deepEqual(await lessons.recordOpened(lessonId, 1, 1000), expected);
    database.close();

    const persistedLessons = new LessonProgressRepository(reopened);
    assert.deepEqual(await persistedLessons.get(lessonId), expected);
    assert.equal(await persistedLessons.get('cs-lesson-002'), undefined);
});

test('updates older records without losing completion or regressing the observed revision', async (t) => {
    const database = new ProgressDatabase(`rdlearn-lesson-update-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    const lessons = new LessonProgressRepository(database);
    const lessonId = 'cs-lesson-001';
    await database.lessonProgress.add({lessonId, contentRevision: 1, lastOpenedAt: 1000, completedAt: 2000});

    await lessons.recordOpened(lessonId, 2, 3000);
    await lessons.recordOpened(lessonId, 1, 1500);
    await lessons.recordCompleted(lessonId, 1, 3500);

    assert.deepEqual(await lessons.get(lessonId), {
        lessonId,
        contentRevision: 2,
        lastOpenedAt: 3000,
        completedAt: 2000,
    });
});

test('serializes writes from two connections and records a first completion only once', async (t) => {
    const database = new ProgressDatabase(`rdlearn-lesson-concurrent-${crypto.randomUUID()}`);
    const secondConnection = new ProgressDatabase(database.name);
    t.after(async () => {
        secondConnection.close();
        await database.delete();
    });
    await database.open();
    await secondConnection.open();
    const lessons = new LessonProgressRepository(database);
    const otherLessons = new LessonProgressRepository(secondConnection);
    const lessonId = 'cs-lesson-003';

    assert.deepEqual(await lessons.recordCompleted(lessonId, 1, 1000), {
        lessonId,
        contentRevision: 1,
        lastOpenedAt: 1000,
        completedAt: 1000,
    });
    await Promise.all([
        lessons.recordCompleted(lessonId, 1, 2500),
        otherLessons.recordOpened(lessonId, 2, 2000),
    ]);
    assert.deepEqual(await lessons.get(lessonId), {
        lessonId,
        contentRevision: 2,
        lastOpenedAt: 2000,
        completedAt: 1000,
    });
});
