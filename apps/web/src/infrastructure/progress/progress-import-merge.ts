import type {ProgressExport} from './database';
import {mergeStartAnswers, startKey, type StartAnswers} from './start-repository.ts';

type ProgressRecords = ProgressExport['records'];

export type DraftConflictPolicy = 'keep-local' | 'use-file';

function earliest(left: number | undefined, right: number | undefined): number | undefined {
    if (left === undefined) return right;
    if (right === undefined) return left;
    return Math.min(left, right);
}

function mergeLessonProgress(local: ProgressRecords['lessonProgress'], file: ProgressRecords['lessonProgress']) {
    const records = new Map(local.map(record => [record.lessonId, record]));
    for (const imported of file) {
        const current = records.get(imported.lessonId);
        records.set(
            imported.lessonId,
            current
                ? {
                      lessonId: imported.lessonId,
                      contentRevision: Math.max(current.contentRevision, imported.contentRevision),
                      lastOpenedAt: Math.max(current.lastOpenedAt, imported.lastOpenedAt),
                      ...(earliest(current.completedAt, imported.completedAt) === undefined
                          ? {}
                          : {completedAt: earliest(current.completedAt, imported.completedAt)}),
                  }
                : imported,
        );
    }
    return [...records.values()];
}

function mergeExerciseProgress(
    local: ProgressRecords['exerciseProgress'],
    file: ProgressRecords['exerciseProgress'],
    attempts: ProgressRecords['exerciseAttempts'],
) {
    const attemptsByExercise = new Map<string, number>();
    for (const attempt of attempts) {
        attemptsByExercise.set(attempt.exerciseId, (attemptsByExercise.get(attempt.exerciseId) ?? 0) + 1);
    }

    const records = new Map(local.map(record => [record.exerciseId, record]));
    for (const imported of file) {
        const current = records.get(imported.exerciseId);
        if (!current) {
            records.set(imported.exerciseId, {
                ...imported,
                attempts: Math.max(imported.attempts, attemptsByExercise.get(imported.exerciseId) ?? 0),
            });
            continue;
        }

        const completedRecords = [current, imported].filter(record => record.completedAt !== undefined);
        const checkedCompletions = completedRecords.filter(record => record.completionSource === 'checked');
        const completionRecords = checkedCompletions.length > 0 ? checkedCompletions : completedRecords;
        const latestBestResult = [current.bestResult, imported.bestResult]
            .filter((result): result is NonNullable<typeof result> => result !== undefined)
            .sort(
                (left, right) =>
                    (right.totalTests === 0 ? 0 : right.passedTests / right.totalTests) -
                    (left.totalTests === 0 ? 0 : left.passedTests / left.totalTests),
            )[0];
        const completedRevision = completionRecords.reduce<number | undefined>(
            (revision, record) => Math.max(revision ?? 0, record.completedRevision ?? record.contentRevision),
            undefined,
        );
        const hintsViewed = Math.max(current.hintsViewed ?? 0, imported.hintsViewed ?? 0);
        const completedAt = completionRecords.reduce<number | undefined>(
            (date, record) => earliest(date, record.completedAt),
            undefined,
        );

        records.set(imported.exerciseId, {
            exerciseId: imported.exerciseId,
            contentRevision: Math.max(current.contentRevision, imported.contentRevision),
            attempts: Math.max(current.attempts, imported.attempts, attemptsByExercise.get(imported.exerciseId) ?? 0),
            solutionViewed: current.solutionViewed || imported.solutionViewed,
            ...(hintsViewed > 0 ? {hintsViewed} : {}),
            ...(completedAt === undefined ? {} : {completedAt}),
            ...(completedRevision === undefined ? {} : {completedRevision}),
            ...(checkedCompletions.length > 0
                ? {completionSource: 'checked' as const}
                : completionRecords[0]?.completionSource
                  ? {completionSource: completionRecords[0].completionSource}
                  : {}),
            ...(latestBestResult === undefined ? {} : {bestResult: latestBestResult}),
        });
    }

    return [...records.values()];
}

function mergeByKey<T>(local: T[], file: T[], getKey: (record: T) => string, merge: (left: T, right: T) => T) {
    const records = new Map(local.map(record => [getKey(record), record]));
    for (const imported of file) {
        const key = getKey(imported);
        const current = records.get(key);
        records.set(key, current ? merge(current, imported) : imported);
    }
    return [...records.values()];
}

export function mergeProgressRecords(
    local: ProgressRecords,
    file: ProgressRecords,
    draftConflictPolicy: DraftConflictPolicy,
): ProgressRecords {
    const exerciseAttempts = mergeByKey(
        local.exerciseAttempts,
        file.exerciseAttempts,
        record => record.requestId,
        (current, imported) => (imported.recordedAt > current.recordedAt ? imported : current),
    );
    const achievementEvents = mergeByKey(
        local.achievementEvents,
        file.achievementEvents,
        record => JSON.stringify([record.type, record.objectId]),
        (current, imported) => ({
            ...current,
            occurredAt: Math.min(current.occurredAt, imported.occurredAt),
            ...(current.xp === undefined && imported.xp === undefined
                ? {}
                : {xp: Math.max(current.xp ?? 0, imported.xp ?? 0)}),
        }),
    );

    return {
        lessonProgress: mergeLessonProgress(local.lessonProgress, file.lessonProgress),
        exerciseProgress: mergeExerciseProgress(local.exerciseProgress, file.exerciseProgress, exerciseAttempts),
        exerciseAttempts,
        drafts: mergeByKey(
            local.drafts,
            file.drafts,
            record => record.exerciseId,
            (current, imported) => (draftConflictPolicy === 'use-file' ? imported : current),
        ),
        bookmarks: mergeByKey(
            local.bookmarks,
            file.bookmarks,
            record => JSON.stringify([record.targetType, record.targetId]),
            (current, imported) => ({...current, createdAt: Math.min(current.createdAt, imported.createdAt)}),
        ),
        settings: mergeByKey(
            local.settings,
            file.settings,
            record => record.key,
            (current, imported) =>
                current.key === startKey
                    ? {
                          key: startKey,
                          value: mergeStartAnswers(current.value as StartAnswers, imported.value as StartAnswers),
                      }
                    : current,
        ),
        achievementEvents,
        metadata: mergeByKey(
            local.metadata,
            file.metadata,
            record => record.key,
            current => current,
        ),
        // The latest answer wins; of two simultaneous ones, the one that asks again sooner.
        questionReviews: mergeByKey(
            local.questionReviews,
            file.questionReviews,
            record => record.questionId,
            (current, imported) =>
                imported.reviewedAt > current.reviewedAt ||
                (imported.reviewedAt === current.reviewedAt && imported.step < current.step)
                    ? imported
                    : current,
        ),
        // The latest decision wins; of two simultaneous ones, the removed mark.
        moduleChecks: mergeByKey(
            local.moduleChecks,
            file.moduleChecks,
            record => JSON.stringify([record.courseId, record.moduleId]),
            (current, imported) =>
                imported.updatedAt > current.updatedAt || (imported.updatedAt === current.updatedAt && !imported.passed)
                    ? imported
                    : current,
        ),
    };
}
