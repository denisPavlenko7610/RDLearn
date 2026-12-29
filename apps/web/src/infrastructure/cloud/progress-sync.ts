import type {Bookmark, ProgressDatabase} from '../progress/database';
import {LessonPlaceRepository} from '../progress/lesson-place-repository.ts';
import {mergeProgressRecords} from '../progress/progress-import-merge.ts';
import {startKey} from '../progress/start-repository.ts';
import {CloudError, cloudSchemaVersion, type ProgressCloud} from './progress-cloud.ts';
import {
    cloudTables,
    decodeSnapshot,
    encodeSnapshot,
    serializeCloudRecords,
    toCloudRecords,
    toProgressRecords,
    type CloudRecords,
} from './progress-snapshot.ts';

const stateKey = 'cloud-sync';
const seenIntervalMs = 30 * 24 * 60 * 60 * 1000;
const maxAttempts = 4;

/** Kept beside the progress, so both disappear together. */
interface SyncState {
    uid: string;
    /** Stays the same when an account deleted for inactivity is created again with a new uid. */
    googleId?: string;
    /** Bookmarks both sides had after the last sync; without them a removed bookmark would keep coming back. */
    bookmarks: string[];
}

export interface SyncOptions {
    googleId?: string;
    /** Drop what another account left on this device instead of merging it. */
    discardLocal?: boolean;
    /** The local database now holds everything known; later edits need another sync. */
    onLocalMerged?: () => void;
    now?: number;
}

export interface SyncResult {
    /** Records from the cloud changed this device, so open pages should read them again. */
    localChanged: boolean;
}

const bookmarkKey = (bookmark: Bookmark) => JSON.stringify([bookmark.targetType, bookmark.targetId]);

async function readState(database: ProgressDatabase): Promise<SyncState | undefined> {
    return (await database.metadata.get(stateKey))?.value as SyncState | undefined;
}

/** True when the progress on this device was last synced by a different person. */
export async function belongsToAnotherAccount(
    database: ProgressDatabase,
    uid: string,
    googleId?: string,
): Promise<boolean> {
    const state = await readState(database);
    if (!state || state.uid === uid) return false;
    return googleId === undefined || state.googleId !== googleId;
}

export async function forgetSyncState(database: ProgressDatabase): Promise<void> {
    await database.metadata.delete(stateKey);
}

function mergeRecords(local: CloudRecords, remote: CloudRecords | null, base: Set<string>): CloudRecords {
    if (!remote) return local;
    const localKeys = new Set(local.bookmarks.map(bookmarkKey));
    const remoteKeys = new Set(remote.bookmarks.map(bookmarkKey));
    // The cloud goes first: when two records are equally good, every device settles on the same one.
    const merged = mergeProgressRecords(toProgressRecords(remote), toProgressRecords(local), 'keep-local');
    return {
        ...toCloudRecords(merged),
        bookmarks: merged.bookmarks.filter(bookmark => {
            const key = bookmarkKey(bookmark);
            return !base.has(key) || (localKeys.has(key) && remoteKeys.has(key));
        }),
    };
}

async function mergeIntoDevice(
    database: ProgressDatabase,
    {uid, googleId}: Pick<SyncState, 'uid' | 'googleId'>,
    remote: CloudRecords | null,
    discardLocal: boolean,
): Promise<{records: CloudRecords; changed: boolean}> {
    const tables = cloudTables(database);
    return database.transaction('rw', [...tables, database.drafts, database.settings, database.metadata], async () => {
        if (discardLocal) {
            await Promise.all([...tables, database.drafts].map(table => table.clear()));
            await new LessonPlaceRepository(database).clear();
            await database.settings.delete(startKey);
        }
        const state = discardLocal ? undefined : await readState(database);
        const local: CloudRecords = {
            lessonProgress: await database.lessonProgress.toArray(),
            exerciseProgress: await database.exerciseProgress.toArray(),
            exerciseAttempts: await database.exerciseAttempts.toArray(),
            bookmarks: await database.bookmarks.toArray(),
            achievementEvents: await database.achievementEvents.toArray(),
            questionReviews: await database.questionReviews.toArray(),
            moduleChecks: await database.moduleChecks.toArray(),
            start: await database.settings.where('key').equals(startKey).toArray(),
        };
        const base = state?.uid === uid ? state.bookmarks : [];
        const records = mergeRecords(local, remote, new Set(base));
        const changed = serializeCloudRecords(records) !== serializeCloudRecords(local);
        if (changed) {
            const kept = new Set(records.bookmarks.map(bookmarkKey));
            const removed = local.bookmarks.filter(bookmark => !kept.has(bookmarkKey(bookmark)));
            await database.lessonProgress.bulkPut(records.lessonProgress);
            await database.exerciseProgress.bulkPut(records.exerciseProgress);
            await database.exerciseAttempts.bulkPut(records.exerciseAttempts);
            await database.bookmarks.bulkPut(records.bookmarks);
            await database.bookmarks.bulkDelete(removed.map(({targetType, targetId}) => [targetType, targetId]));
            await database.achievementEvents.bulkPut(records.achievementEvents);
            await database.questionReviews.bulkPut(records.questionReviews);
            await database.moduleChecks.bulkPut(records.moduleChecks);
            await database.settings.bulkPut(records.start);
        }
        // The owner is recorded with the first merged record; the bookmark base only once the cloud has them.
        await database.metadata.put({key: stateKey, value: {uid, googleId, bookmarks: base} satisfies SyncState});
        return {records, changed: changed || discardLocal};
    });
}

/** Brings the device and the cloud copy to the same state. The local database stays the source for the pages. */
export async function syncProgress(
    database: ProgressDatabase,
    cloud: ProgressCloud,
    uid: string,
    {googleId, discardLocal = false, onLocalMerged, now = Date.now()}: SyncOptions = {},
): Promise<SyncResult> {
    let localChanged = false;
    for (let attempt = 1; ; attempt += 1) {
        const copy = await cloud.load();
        if (copy && copy.schemaVersion > cloudSchemaVersion) throw new CloudError('newer-version');
        const remote = copy ? await decodeSnapshot(copy.snapshot) : null;

        const merged = await mergeIntoDevice(database, {uid, googleId}, remote, discardLocal && attempt === 1);
        localChanged ||= merged.changed;
        onLocalMerged?.();

        const {text, snapshot} = await encodeSnapshot(merged.records);
        if (copy && remote && serializeCloudRecords(remote) === text) {
            if (now - copy.lastSeenAt > seenIntervalMs) await cloud.markSeen();
        } else {
            try {
                await cloud.save(copy?.revision ?? 0, snapshot);
            } catch (error) {
                // Another device saved in between: read its copy and merge again.
                if (error instanceof CloudError && error.kind === 'conflict' && attempt < maxAttempts) continue;
                throw error;
            }
        }

        await database.metadata.put({
            key: stateKey,
            value: {uid, googleId, bookmarks: merged.records.bookmarks.map(bookmarkKey)} satisfies SyncState,
        });
        return {localChanged};
    }
}
