import type {ProgressDatabase, ProgressExport} from '../progress/database';
import {parseProgressImport} from '../progress/progress-import.ts';
import {CloudError, maxSnapshotBytes} from './progress-cloud.ts';

type ProgressRecords = ProgressExport['records'];

/** Code never leaves the device, so drafts are deliberately absent. */
const cloudStores = [
    'lessonProgress',
    'exerciseProgress',
    'exerciseAttempts',
    'bookmarks',
    'achievementEvents',
    'questionReviews',
    'moduleChecks',
] as const satisfies (keyof ProgressRecords)[];

export type CloudRecords = Pick<ProgressRecords, (typeof cloudStores)[number]>;

export function cloudTables(database: ProgressDatabase) {
    return cloudStores.map(store => database[store]);
}

export function toCloudRecords(records: CloudRecords): CloudRecords {
    return {
        lessonProgress: records.lessonProgress,
        exerciseProgress: records.exerciseProgress,
        exerciseAttempts: records.exerciseAttempts,
        bookmarks: records.bookmarks,
        achievementEvents: records.achievementEvents,
        questionReviews: records.questionReviews,
        moduleChecks: records.moduleChecks,
    };
}

export function toProgressRecords(records: CloudRecords): ProgressRecords {
    return {...toCloudRecords(records), drafts: [], settings: [], metadata: []};
}

/** The same progress always gives the same text, whatever order the browser returned it in. */
export function serializeCloudRecords(records: CloudRecords): string {
    const sortKeys = (_key: string, value: unknown) =>
        typeof value === 'object' && value !== null && !Array.isArray(value)
            ? Object.fromEntries(Object.entries(value).sort(([left], [right]) => (left < right ? -1 : 1)))
            : value;
    const sorted = Object.fromEntries(
        cloudStores.map(store => [store, records[store].map(record => JSON.stringify(record, sortKeys)).sort()]),
    );
    return `{${cloudStores.map(store => `"${store}":[${sorted[store].join(',')}]`).join(',')}}`;
}

async function pipe(bytes: Uint8Array<ArrayBuffer>, transform: CompressionStream | DecompressionStream) {
    const stream = new Blob([bytes]).stream().pipeThrough(transform);
    return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Compresses the records; when they are too large, the oldest attempts stay only on the device. */
export async function encodeSnapshot(
    records: CloudRecords,
    maxBytes = maxSnapshotBytes,
): Promise<{text: string; snapshot: Uint8Array}> {
    const newestAttempts = [...records.exerciseAttempts].sort(
        (left, right) => right.recordedAt - left.recordedAt || (left.requestId < right.requestId ? -1 : 1),
    );
    for (let kept = newestAttempts.length; ; kept = Math.floor(kept * 0.75)) {
        const text = serializeCloudRecords({...records, exerciseAttempts: newestAttempts.slice(0, kept)});
        const snapshot = await pipe(new TextEncoder().encode(text), new CompressionStream('gzip'));
        if (snapshot.byteLength <= maxBytes) return {text, snapshot};
        if (kept === 0) throw new CloudError('too-large');
    }
}

/** Reads a copy with the same strict validation as an imported file. */
export async function decodeSnapshot(snapshot: Uint8Array): Promise<CloudRecords> {
    try {
        const bytes = await pipe(new Uint8Array(snapshot), new DecompressionStream('gzip'));
        const records = JSON.parse(new TextDecoder().decode(bytes)) as CloudRecords;
        const file = {
            schemaVersion: 1,
            exportedAt: new Date(0).toISOString(),
            records: {...records, drafts: [], settings: [], metadata: []},
        };
        return toCloudRecords(parseProgressImport(JSON.stringify(file)).records);
    } catch (error) {
        throw new CloudError('damaged', {cause: error});
    }
}
