import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mergeProgressRecords} from '../../src/infrastructure/progress/progress-import-merge.ts';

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
        questionReviews: [],
        moduleChecks: [],
    };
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

test('the latest review of a question wins in either direction', () => {
    const review = (questionId, step, reviewedAt) => ({questionId, step, reviewedAt});
    const phone = {...emptyRecords(), questionReviews: [review('q1', 2, 10), review('q2', 0, 30), review('q3', 1, 40)]};
    const laptop = {
        ...emptyRecords(),
        questionReviews: [review('q1', 0, 20), review('q2', 1, 30), review('q4', 1, 50)],
    };
    const expected = [review('q1', 0, 20), review('q2', 0, 30), review('q3', 1, 40), review('q4', 1, 50)];
    for (const [local, file] of [
        [phone, laptop],
        [laptop, phone],
    ]) {
        const merged = mergeProgressRecords(local, file, 'keep-local').questionReviews;
        assert.deepEqual(
            merged.sort((left, right) => left.questionId.localeCompare(right.questionId)),
            expected,
        );
    }
});

test('merges viewed hint counts by keeping the furthest revealed hint', () => {
    const progress = hintsViewed => ({
        exerciseId: 'exercise-1',
        contentRevision: 1,
        attempts: 0,
        solutionViewed: false,
        hintsViewed,
    });
    const phone = {...emptyRecords(), exerciseProgress: [progress(1)]};
    const laptop = {...emptyRecords(), exerciseProgress: [progress(3)]};

    assert.equal(mergeProgressRecords(phone, laptop, 'keep-local').exerciseProgress[0].hintsViewed, 3);
    assert.equal(mergeProgressRecords(laptop, phone, 'keep-local').exerciseProgress[0].hintsViewed, 3);
});
