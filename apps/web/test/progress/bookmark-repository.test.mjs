import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {BookmarkRepository} from '../../src/infrastructure/progress/bookmark-repository.ts';

test('toggles bookmarks independently by target type and persists them after reconnecting', async t => {
    const database = new ProgressDatabase(`rdlearn-bookmark-test-${crypto.randomUUID()}`);
    const reopened = new ProgressDatabase(database.name);
    t.after(async () => {
        reopened.close();
        await database.delete();
    });
    const bookmarks = new BookmarkRepository(database);

    assert.equal(await bookmarks.isBookmarked('lesson', 'cs-lesson-001'), false);
    assert.equal(await bookmarks.toggle('lesson', 'cs-lesson-001', 1000), true);
    assert.equal(await bookmarks.isBookmarked('exercise', 'cs-lesson-001'), false);
    assert.equal(await bookmarks.toggle('exercise', 'cs-lesson-001', 2000), true);
    database.close();

    const persistedBookmarks = new BookmarkRepository(reopened);
    assert.equal(await persistedBookmarks.isBookmarked('lesson', 'cs-lesson-001'), true);
    assert.equal(await persistedBookmarks.isBookmarked('exercise', 'cs-lesson-001'), true);
    assert.equal(await persistedBookmarks.toggle('lesson', 'cs-lesson-001', 3000), false);
    assert.equal(await persistedBookmarks.isBookmarked('lesson', 'cs-lesson-001'), false);
    assert.equal(await persistedBookmarks.isBookmarked('exercise', 'cs-lesson-001'), true);
});

test('serializes toggles from two database connections', async t => {
    const database = new ProgressDatabase(`rdlearn-bookmark-concurrent-${crypto.randomUUID()}`);
    const secondConnection = new ProgressDatabase(database.name);
    t.after(async () => {
        secondConnection.close();
        await database.delete();
    });
    await database.open();
    await secondConnection.open();
    const bookmarks = new BookmarkRepository(database);
    const otherBookmarks = new BookmarkRepository(secondConnection);

    const toggled = await Promise.all([
        bookmarks.toggle('lesson', 'cs-lesson-002', 1000),
        otherBookmarks.toggle('lesson', 'cs-lesson-002', 2000),
    ]);

    assert.deepEqual(toggled.sort(), [false, true]);
    assert.equal(await bookmarks.isBookmarked('lesson', 'cs-lesson-002'), false);
});
