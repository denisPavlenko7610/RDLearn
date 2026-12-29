import type {
    AchievementEvent,
    Bookmark,
    Draft,
    ExerciseAttempt,
    ExerciseProgress,
    ExerciseTestResult,
    LessonProgress,
    ModuleCheck,
    ProgressExport,
    QuestionReview,
} from './database';
import {startKey} from './start-repository.ts';
import {messages} from '../../locales/index.ts';

type UnknownRecord = Record<string, unknown>;
type KeyValueRecord = { key: string; value: unknown };

function isRecord(value: unknown): value is UnknownRecord {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(record: UnknownRecord, required: string[], optional: string[] = []): boolean {
    const allowed = new Set([...required, ...optional]);
    return required.every(key => Object.hasOwn(record, key)) && Object.keys(record).every(key => allowed.has(key));
}

function hasOptionalValue(record: UnknownRecord, key: string, isValid: (value: unknown) => boolean): boolean {
    return !Object.hasOwn(record, key) || isValid(record[key]);
}

function isNonEmptyString(value: unknown): value is string {
    return typeof value === 'string' && value.length > 0;
}

function isNonNegativeNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isNonNegativeInteger(value: unknown): value is number {
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isExerciseTestResult(value: unknown): value is ExerciseTestResult {
    return (
        isRecord(value) &&
        hasExactKeys(value, ['passedTests', 'totalTests']) &&
        isNonNegativeInteger(value.passedTests) &&
        isNonNegativeInteger(value.totalTests) &&
        value.passedTests <= value.totalTests
    );
}

function isLessonProgress(value: unknown): value is LessonProgress {
    return (
        isRecord(value) &&
        hasExactKeys(value, ['lessonId', 'contentRevision', 'lastOpenedAt'], ['completedAt']) &&
        isNonEmptyString(value.lessonId) &&
        isNonNegativeInteger(value.contentRevision) &&
        isNonNegativeNumber(value.lastOpenedAt) &&
        hasOptionalValue(value, 'completedAt', isNonNegativeNumber)
    );
}

function isExerciseProgress(value: unknown): value is ExerciseProgress {
    return (
        isRecord(value) &&
        hasExactKeys(
            value,
            ['exerciseId', 'contentRevision', 'attempts', 'solutionViewed'],
            ['completedAt', 'completedRevision', 'completionSource', 'bestResult', 'hintsViewed'],
        ) &&
        isNonEmptyString(value.exerciseId) &&
        isNonNegativeInteger(value.contentRevision) &&
        isNonNegativeInteger(value.attempts) &&
        typeof value.solutionViewed === 'boolean' &&
        hasOptionalValue(value, 'completedAt', isNonNegativeNumber) &&
        hasOptionalValue(value, 'completedRevision', isNonNegativeInteger) &&
        hasOptionalValue(value, 'completionSource', source => source === 'checked' || source === 'manual') &&
        hasOptionalValue(value, 'bestResult', isExerciseTestResult) &&
        hasOptionalValue(value, 'hintsViewed', isNonNegativeInteger)
    );
}

function isExerciseAttempt(value: unknown): value is ExerciseAttempt {
    return (
        isRecord(value) &&
        hasExactKeys(value, ['requestId', 'exerciseId', 'contentRevision', 'recordedAt', 'status'], ['testResult']) &&
        isNonEmptyString(value.requestId) &&
        isNonEmptyString(value.exerciseId) &&
        isNonNegativeInteger(value.contentRevision) &&
        isNonNegativeNumber(value.recordedAt) &&
        typeof value.status === 'string' &&
        ['passed', 'failed-tests', 'compile-error', 'runtime-error', 'timeout'].includes(value.status) &&
        hasOptionalValue(value, 'testResult', isExerciseTestResult)
    );
}

function isDraft(value: unknown): value is Draft {
    return (
        isRecord(value) &&
        hasExactKeys(value, ['exerciseId', 'contentRevision', 'source', 'updatedAt']) &&
        isNonEmptyString(value.exerciseId) &&
        isNonNegativeInteger(value.contentRevision) &&
        typeof value.source === 'string' &&
        isNonNegativeNumber(value.updatedAt)
    );
}

function isBookmark(value: unknown): value is Bookmark {
    return (
        isRecord(value) &&
        hasExactKeys(value, ['targetType', 'targetId', 'createdAt']) &&
        typeof value.targetType === 'string' &&
        ['lesson', 'exercise', 'article'].includes(value.targetType) &&
        isNonEmptyString(value.targetId) &&
        isNonNegativeNumber(value.createdAt)
    );
}

function isStartAnswers(value: unknown): boolean {
    return (
        isRecord(value) &&
        hasExactKeys(value, [], ['language', 'experience', 'minutes', 'done', 'updatedAt']) &&
        hasOptionalValue(value, 'language', isNonEmptyString) &&
        hasOptionalValue(value, 'experience', isNonEmptyString) &&
        hasOptionalValue(value, 'minutes', isNonNegativeNumber) &&
        hasOptionalValue(value, 'done', done => typeof done === 'boolean') &&
        hasOptionalValue(value, 'updatedAt', isNonNegativeNumber)
    );
}

function isKeyValueRecord(value: unknown): value is KeyValueRecord {
    return (
        isRecord(value) &&
        hasExactKeys(value, ['key', 'value']) &&
        isNonEmptyString(value.key) &&
        isJsonValue(value.value) &&
        (value.key !== startKey || isStartAnswers(value.value))
    );
}

function isAchievementEvent(value: unknown): value is AchievementEvent {
    return (
        isRecord(value) &&
        hasExactKeys(value, ['type', 'objectId', 'occurredAt'], ['xp']) &&
        isNonEmptyString(value.type) &&
        isNonEmptyString(value.objectId) &&
        isNonNegativeNumber(value.occurredAt) &&
        hasOptionalValue(value, 'xp', isNonNegativeNumber)
    );
}

function isQuestionReview(value: unknown): value is QuestionReview {
    return (
        isRecord(value) &&
        hasExactKeys(value, ['questionId', 'step', 'reviewedAt']) &&
        isNonEmptyString(value.questionId) &&
        isNonNegativeInteger(value.step) &&
        isNonNegativeNumber(value.reviewedAt)
    );
}

function isModuleCheck(value: unknown): value is ModuleCheck {
    return (
        isRecord(value) &&
        hasExactKeys(value, ['courseId', 'moduleId', 'exerciseId', 'exerciseRevision', 'passed', 'updatedAt'], [
            'assessmentRevision', 'creditRevision',
        ]) &&
        (value.assessmentRevision === undefined || isNonNegativeInteger(value.assessmentRevision)) &&
        (value.creditRevision === undefined || isNonNegativeInteger(value.creditRevision)) &&
        isNonEmptyString(value.courseId) &&
        isNonEmptyString(value.moduleId) &&
        isNonEmptyString(value.exerciseId) &&
        isNonNegativeInteger(value.exerciseRevision) &&
        typeof value.passed === 'boolean' &&
        isNonNegativeNumber(value.updatedAt)
    );
}

function isJsonValue(value: unknown): boolean {
    const pending = [value];
    while (pending.length > 0) {
        const current = pending.pop();
        if (typeof current === 'number' && !Number.isFinite(current)) return false;
        if (Array.isArray(current)) {
            for (const item of current) pending.push(item);
        } else if (isRecord(current)) {
            for (const item of Object.values(current)) pending.push(item);
        }
    }
    return true;
}

function reject(reason: string): never {
    throw new Error(messages.progressImport.validation.invalidFile(reason));
}

function assertRecordArray<T>(
    value: unknown,
    store: string,
    isValid: (record: unknown) => record is T,
    getKey: (record: T) => string,
): asserts value is T[] {
    if (!Array.isArray(value)) reject(messages.progressImport.validation.tableMustBeArray(store));

    const keys = new Set<string>();
    for (const record of value) {
        if (!isValid(record)) reject(messages.progressImport.validation.invalidRecord(store));
        const key = getKey(record);
        if (keys.has(key)) reject(messages.progressImport.validation.duplicateKey(store));
        keys.add(key);
    }
}

export function parseProgressImport(source: string): ProgressExport {
    let value: unknown;
    try {
        value = JSON.parse(source);
    } catch {
        reject(messages.progressImport.validation.parseJson);
    }

    if (!isRecord(value) || !hasExactKeys(value, ['schemaVersion', 'exportedAt', 'records'])) {
        reject(messages.progressImport.validation.invalidStructure);
    }
    if (value.schemaVersion !== 1) reject(messages.progressImport.validation.unsupportedSchema);
    if (typeof value.exportedAt !== 'string' || !Number.isFinite(Date.parse(value.exportedAt))) {
        reject(messages.progressImport.validation.invalidExportDate);
    }

    const records = value.records;
    const stores = [
        'lessonProgress',
        'exerciseProgress',
        'exerciseAttempts',
        'drafts',
        'bookmarks',
        'settings',
        'achievementEvents',
        'metadata',
    ];
    if (!isRecord(records) || !hasExactKeys(records, stores, ['questionReviews', 'moduleChecks'])) {
        reject(messages.progressImport.validation.invalidStores);
    }
    // Copies made before the review existed have no such table.
    records.questionReviews ??= [];
    records.moduleChecks ??= [];

    assertRecordArray(records.lessonProgress, 'lessonProgress', isLessonProgress, record => record.lessonId);
    assertRecordArray(records.exerciseProgress, 'exerciseProgress', isExerciseProgress, record => record.exerciseId);
    assertRecordArray(records.exerciseAttempts, 'exerciseAttempts', isExerciseAttempt, record => record.requestId);
    assertRecordArray(records.drafts, 'drafts', isDraft, record => record.exerciseId);
    assertRecordArray(records.bookmarks, 'bookmarks', isBookmark, record =>
        JSON.stringify([record.targetType, record.targetId]),
    );
    assertRecordArray(records.settings, 'settings', isKeyValueRecord, record => record.key);
    assertRecordArray(records.achievementEvents, 'achievementEvents', isAchievementEvent, record =>
        JSON.stringify([record.type, record.objectId]),
    );
    assertRecordArray(records.metadata, 'metadata', isKeyValueRecord, record => record.key);
    assertRecordArray(records.questionReviews, 'questionReviews', isQuestionReview, record => record.questionId);
    assertRecordArray(records.moduleChecks, 'moduleChecks', isModuleCheck, record =>
        JSON.stringify([record.courseId, record.moduleId]),
    );

    return value as unknown as ProgressExport;
}