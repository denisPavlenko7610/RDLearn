import type {ProgressExport} from './database';

type ProgressRecords = ProgressExport['records'];

export interface ProgressImportPreviewRow {
    store: keyof ProgressRecords;
    localCount: number;
    fileCount: number;
    newInFileCount: number;
    onlyInBrowserCount: number;
    matchingKeyCount: number;
    changedCount: number;
    unchangedCount: number;
}

export interface ProgressImportPreview {
    rows: ProgressImportPreviewRow[];
    totals: Omit<ProgressImportPreviewRow, 'store'>;
}

function areEqual(left: unknown, right: unknown): boolean {
    if (left === right) return true;
    if (typeof left !== typeof right || left === null || right === null) return false;
    if (typeof left !== 'object') return false;

    if (Array.isArray(left) || Array.isArray(right)) {
        return (
            Array.isArray(left) &&
            Array.isArray(right) &&
            left.length === right.length &&
            left.every((value, index) => areEqual(value, right[index]))
        );
    }

    const leftRecord = left as Record<string, unknown>;
    const rightRecord = right as Record<string, unknown>;
    const leftKeys = Object.keys(leftRecord).sort();
    const rightKeys = Object.keys(rightRecord).sort();
    return (
        leftKeys.length === rightKeys.length &&
        leftKeys.every((key, index) => key === rightKeys[index] && areEqual(leftRecord[key], rightRecord[key]))
    );
}

function compareRecords<T>(local: T[], file: T[], getKey: (record: T) => string) {
    const localByKey = new Map(local.map(record => [getKey(record), record]));
    let newInFileCount = 0;
    let matchingKeyCount = 0;
    let changedCount = 0;
    let unchangedCount = 0;

    for (const fileRecord of file) {
        const localRecord = localByKey.get(getKey(fileRecord));
        if (localRecord === undefined) {
            newInFileCount++;
            continue;
        }

        matchingKeyCount++;
        if (areEqual(localRecord, fileRecord)) unchangedCount++;
        else changedCount++;
    }

    return {
        localCount: local.length,
        fileCount: file.length,
        newInFileCount,
        onlyInBrowserCount: local.length - matchingKeyCount,
        matchingKeyCount,
        changedCount,
        unchangedCount,
    };
}

export function createProgressImportPreview(local: ProgressRecords, file: ProgressRecords): ProgressImportPreview {
    const rows: ProgressImportPreviewRow[] = [
        {
            store: 'lessonProgress',
            ...compareRecords(local.lessonProgress, file.lessonProgress, record => record.lessonId),
        },
        {
            store: 'exerciseProgress',
            ...compareRecords(local.exerciseProgress, file.exerciseProgress, record => record.exerciseId),
        },
        {
            store: 'exerciseAttempts',
            ...compareRecords(local.exerciseAttempts, file.exerciseAttempts, record => record.requestId),
        },
        {
            store: 'drafts',
            ...compareRecords(local.drafts, file.drafts, record => record.exerciseId),
        },
        {
            store: 'bookmarks',
            ...compareRecords(local.bookmarks, file.bookmarks, record =>
                JSON.stringify([record.targetType, record.targetId]),
            ),
        },
        {
            store: 'settings',
            ...compareRecords(local.settings, file.settings, record => record.key),
        },
        {
            store: 'achievementEvents',
            ...compareRecords(local.achievementEvents, file.achievementEvents, record =>
                JSON.stringify([record.type, record.objectId]),
            ),
        },
        {
            store: 'metadata',
            ...compareRecords(local.metadata, file.metadata, record => record.key),
        },
    ];

    const totals = rows.reduce(
        (sum, row) => ({
            localCount: sum.localCount + row.localCount,
            fileCount: sum.fileCount + row.fileCount,
            newInFileCount: sum.newInFileCount + row.newInFileCount,
            onlyInBrowserCount: sum.onlyInBrowserCount + row.onlyInBrowserCount,
            matchingKeyCount: sum.matchingKeyCount + row.matchingKeyCount,
            changedCount: sum.changedCount + row.changedCount,
            unchangedCount: sum.unchangedCount + row.unchangedCount,
        }),
        {
            localCount: 0,
            fileCount: 0,
            newInFileCount: 0,
            onlyInBrowserCount: 0,
            matchingKeyCount: 0,
            changedCount: 0,
            unchangedCount: 0,
        },
    );

    return {rows, totals};
}
