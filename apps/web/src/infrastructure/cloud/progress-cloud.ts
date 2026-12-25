/** 2 added the question reviews: pages of version 1 would take such a copy for a damaged one. */
export const cloudSchemaVersion = 2;
/** The same limit is enforced by firebase/firestore.rules. */
export const maxSnapshotBytes = 200 * 1024;

export interface CloudCopy {
    schemaVersion: number;
    /** Grows by one with every write; a write based on an older number is a conflict. */
    revision: number;
    lastSeenAt: number;
    snapshot: Uint8Array;
}

/** Storage of one learner's copy. Nothing outside the adapter knows about Firebase. */
export interface ProgressCloud {
    load(): Promise<CloudCopy | null>;
    /** Writes revision `baseRevision + 1`, or throws a `conflict` when the copy has changed since it was read. */
    save(baseRevision: number, snapshot: Uint8Array): Promise<void>;
    /** Marks a visit without changing the copy. */
    markSeen(): Promise<void>;
    remove(): Promise<void>;
}

export type CloudErrorKind =
    'conflict' | 'offline' | 'quota' | 'denied' | 'newer-version' | 'damaged' | 'too-large' | 'unknown';

export class CloudError extends Error {
    readonly kind: CloudErrorKind;

    constructor(kind: CloudErrorKind, options?: ErrorOptions) {
        super(`Cloud progress: ${kind}`, options);
        this.name = 'CloudError';
        this.kind = kind;
    }
}
