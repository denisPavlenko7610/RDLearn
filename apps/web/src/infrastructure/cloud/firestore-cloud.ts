import {
    Bytes,
    deleteDoc,
    doc,
    getDoc,
    runTransaction,
    serverTimestamp,
    updateDoc,
    type Firestore,
    type Timestamp,
} from 'firebase/firestore/lite';
import {CloudError, cloudSchemaVersion, type CloudErrorKind, type ProgressCloud} from './progress-cloud.ts';

const errorKinds: Record<string, CloudErrorKind> = {
    aborted: 'conflict',
    unavailable: 'offline',
    'deadline-exceeded': 'offline',
    'resource-exhausted': 'quota',
    'permission-denied': 'denied',
    unauthenticated: 'denied',
};

async function translateErrors<T>(action: () => Promise<T>): Promise<T> {
    try {
        return await action();
    } catch (error) {
        if (error instanceof CloudError) throw error;
        const code = error instanceof Error && 'code' in error ? String(error.code).split('/').at(-1)! : '';
        throw new CloudError(errorKinds[code] ?? 'unknown', {cause: error});
    }
}

interface StoredCopy {
    schemaVersion: number;
    revision: number;
    lastSeenAt: Timestamp;
    snapshot: Bytes;
}

export type FirestoreCloudOperation =
    'adapter.load' | 'adapter.save' | 'adapter.markSeen' | 'adapter.remove' | 'transaction.get' | 'transaction.set';

export function createFirestoreCloud(
    firestore: Firestore,
    uid: string,
    onOperation?: (operation: FirestoreCloudOperation) => void,
): ProgressCloud {
    const reference = doc(firestore, 'users', uid, 'progress', 'main');

    return {
        load: () => {
            onOperation?.('adapter.load');
            return translateErrors(async () => {
                const stored = (await getDoc(reference)).data() as StoredCopy | undefined;
                if (!stored) return null;
                return {
                    schemaVersion: stored.schemaVersion,
                    revision: stored.revision,
                    lastSeenAt: stored.lastSeenAt.toMillis(),
                    snapshot: stored.snapshot.toUint8Array(),
                };
            });
        },
        save: (baseRevision, snapshot) => {
            onOperation?.('adapter.save');
            return translateErrors(() =>
                runTransaction(firestore, async transaction => {
                    onOperation?.('transaction.get');
                    const stored = (await transaction.get(reference)).data() as StoredCopy | undefined;
                    if ((stored?.revision ?? 0) !== baseRevision) throw new CloudError('conflict');
                    onOperation?.('transaction.set');
                    transaction.set(reference, {
                        schemaVersion: cloudSchemaVersion,
                        revision: baseRevision + 1,
                        updatedAt: serverTimestamp(),
                        lastSeenAt: serverTimestamp(),
                        snapshot: Bytes.fromUint8Array(snapshot),
                    });
                }),
            );
        },
        markSeen: () => {
            onOperation?.('adapter.markSeen');
            return translateErrors(() => updateDoc(reference, {lastSeenAt: serverTimestamp()}));
        },
        remove: () => {
            onOperation?.('adapter.remove');
            return translateErrors(() => deleteDoc(reference));
        },
    };
}
