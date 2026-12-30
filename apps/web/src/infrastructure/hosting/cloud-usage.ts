/** What the free plan of Cloud Firestore gives: https://firebase.google.com/docs/firestore/quotas */
export const cloudLimits = {reads: 50_000, writes: 20_000, deletes: 20_000, bytes: 1024 ** 3};

export interface CloudUsage {
    /** Since the last midnight in California: then Google starts a new day. */
    reads: number;
    writes: number;
    deletes: number;
    /** Null until Google measures a new database. */
    bytes: number | null;
}

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

export function parseCloudUsage(value: unknown): CloudUsage | null {
    if (typeof value !== 'object' || value === null) return null;
    const {reads, writes, deletes, bytes} = value as Record<string, unknown>;
    if (!isCount(reads) || !isCount(writes) || !isCount(deletes) || (bytes !== null && !isCount(bytes))) return null;
    return {reads, writes, deletes, bytes};
}

/** Null when the site has no access to the statistics (ADR-037). */
export async function loadCloudUsage(signal?: AbortSignal): Promise<CloudUsage | null> {
    try {
        const response = await fetch('/api/v1/cloud-usage', {signal});
        return response.ok ? parseCloudUsage(await response.json()) : null;
    } catch {
        return null;
    }
}
