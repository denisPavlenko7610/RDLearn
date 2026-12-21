import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createProgressImportPreview} from '../src/infrastructure/progress/progress-import-preview.ts';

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

test('previews new, unchanged, and changed records across composite keys', () => {
    const local = emptyRecords();
    local.lessonProgress = [
        {lessonId: 'lesson-1', contentRevision: 1, lastOpenedAt: 10},
        {lessonId: 'lesson-2', contentRevision: 1, lastOpenedAt: 20},
    ];
    local.exerciseProgress = [{exerciseId: 'local-only', contentRevision: 1, attempts: 1, solutionViewed: false}];
    local.bookmarks = [{targetType: 'lesson', targetId: 'same-id', createdAt: 10}];
    local.settings = [{key: 'theme', value: {mode: 'dark', contrast: 1}}];

    const file = emptyRecords();
    file.lessonProgress = [
        {lessonId: 'lesson-1', contentRevision: 1, lastOpenedAt: 10},
        {lessonId: 'lesson-2', contentRevision: 2, lastOpenedAt: 20},
        {lessonId: 'lesson-3', contentRevision: 1, lastOpenedAt: 30},
    ];
    file.bookmarks = [
        {targetType: 'lesson', targetId: 'same-id', createdAt: 10},
        {targetType: 'exercise', targetId: 'same-id', createdAt: 15},
    ];
    file.settings = [{key: 'theme', value: {contrast: 1, mode: 'dark'}}];

    const preview = createProgressImportPreview(local, file);

    assert.deepEqual(
        preview.rows.find(row => row.store === 'lessonProgress'),
        {
            store: 'lessonProgress',
            localCount: 2,
            fileCount: 3,
            newInFileCount: 1,
            onlyInBrowserCount: 0,
            matchingKeyCount: 2,
            changedCount: 1,
            unchangedCount: 1,
        },
    );
    assert.deepEqual(
        preview.rows.find(row => row.store === 'bookmarks'),
        {
            store: 'bookmarks',
            localCount: 1,
            fileCount: 2,
            newInFileCount: 1,
            onlyInBrowserCount: 0,
            matchingKeyCount: 1,
            changedCount: 0,
            unchangedCount: 1,
        },
    );
    assert.equal(preview.rows.find(row => row.store === 'settings')?.changedCount, 0);
    assert.equal(preview.rows.find(row => row.store === 'exerciseProgress')?.onlyInBrowserCount, 1);
    assert.deepEqual(preview.totals, {
        localCount: 5,
        fileCount: 6,
        newInFileCount: 2,
        onlyInBrowserCount: 1,
        matchingKeyCount: 4,
        changedCount: 1,
        unchangedCount: 3,
    });
});

test('returns zeroed rows when both stores are empty', () => {
    const empty = emptyRecords();

    const preview = createProgressImportPreview(empty, emptyRecords());

    assert.equal(preview.rows.length, 8);
    assert.deepEqual(preview.totals, {
        localCount: 0,
        fileCount: 0,
        newInFileCount: 0,
        onlyInBrowserCount: 0,
        matchingKeyCount: 0,
        changedCount: 0,
        unchangedCount: 0,
    });
});
