import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseProgressImport} from '../../src/infrastructure/progress/progress-import.ts';

function validExport() {
    return {
        schemaVersion: 1,
        exportedAt: '2026-12-20T12:00:00.000Z',
        records: {
            lessonProgress: [{lessonId: 'lesson-1', contentRevision: 1, lastOpenedAt: 100, completedAt: 200}],
            exerciseProgress: [
                {
                    exerciseId: 'exercise-1',
                    contentRevision: 1,
                    attempts: 2,
                    solutionViewed: false,
                    completedAt: 300,
                    completedRevision: 1,
                    completionSource: 'checked',
                    bestResult: {passedTests: 2, totalTests: 2},
                },
            ],
            exerciseAttempts: [
                {
                    requestId: 'request-1',
                    exerciseId: 'exercise-1',
                    contentRevision: 1,
                    recordedAt: 400,
                    status: 'passed',
                    testResult: {passedTests: 2, totalTests: 2},
                },
            ],
            drafts: [{exerciseId: 'exercise-1', contentRevision: 1, source: '', updatedAt: 500}],
            bookmarks: [{targetType: 'lesson', targetId: 'lesson-1', createdAt: 600}],
            settings: [{key: 'theme', value: 'dark'}],
            achievementEvents: [{type: 'first-run', objectId: 'app', occurredAt: 700, xp: 0}],
            metadata: [{key: 'last-export', value: {source: 'manual', count: 1}}],
            questionReviews: [{questionId: 'cs-q-001', step: 2, reviewedAt: 800}],
            moduleChecks: [
                {
                    courseId: 'csharp-basic',
                    moduleId: 'awakening',
                    exerciseId: 'exercise-1',
                    exerciseRevision: 1,
                    passed: true,
                    updatedAt: 900,
                },
            ],
        },
    };
}

test('accepts a complete version 1 progress export', () => {
    const exported = validExport();

    assert.deepEqual(parseProgressImport(JSON.stringify(exported)), exported);
});

test('accepts an optional non-negative hint view count and rejects invalid counts', () => {
    const exported = validExport();
    exported.records.exerciseProgress[0].hintsViewed = 2;
    assert.deepEqual(parseProgressImport(JSON.stringify(exported)), exported);

    for (const hintsViewed of [-1, 1.5, '2', Number.MAX_SAFE_INTEGER + 1]) {
        const damaged = validExport();
        damaged.records.exerciseProgress[0].hintsViewed = hintsViewed;
        assert.throws(() => parseProgressImport(JSON.stringify(damaged)), /exerciseProgress/);
    }
});

test('accepts a file made before the reviews existed and rejects damaged reviews', () => {
    const old = validExport();
    delete old.records.questionReviews;
    assert.deepEqual(parseProgressImport(JSON.stringify(old)).records.questionReviews, []);

    for (const change of [{step: -1}, {step: 1.5}, {reviewedAt: '1'}, {questionId: ''}, {extra: 1}]) {
        const damaged = validExport();
        Object.assign(damaged.records.questionReviews[0], change);
        assert.throws(() => parseProgressImport(JSON.stringify(damaged)), /questionReviews/);
    }
});

test('rejects malformed JSON and unsupported schema versions', () => {
    assert.throws(() => parseProgressImport('{broken'), /JSON/);

    const unsupported = validExport();
    unsupported.schemaVersion = 2;
    assert.throws(() => parseProgressImport(JSON.stringify(unsupported)), /версия схемы/);
});

test('rejects missing tables and malformed records', () => {
    const missingTable = validExport();
    delete missingTable.records.drafts;
    assert.throws(() => parseProgressImport(JSON.stringify(missingTable)), /список таблиц/);

    const invalidRecord = validExport();
    invalidRecord.records.lessonProgress[0].contentRevision = '1';
    assert.throws(() => parseProgressImport(JSON.stringify(invalidRecord)), /lessonProgress/);
});

test('rejects duplicate IndexedDB keys and non-finite JSON numbers', () => {
    const duplicates = validExport();
    duplicates.records.bookmarks.push({...duplicates.records.bookmarks[0]});
    assert.throws(() => parseProgressImport(JSON.stringify(duplicates)), /повторяется ключ/);

    const nonFinite = JSON.stringify(validExport()).replace('"value":"dark"', '"value":1e400');
    assert.throws(() => parseProgressImport(nonFinite), /settings/);
});
