/** What the free plan of Cloud Firestore gives: https://firebase.google.com/docs/firestore/quotas */
export const cloudLimits = {reads: 50_000, writes: 20_000, deletes: 20_000, bytes: 1024 ** 3};

export interface CloudUsage {
    /** Since the last midnight in California: then Google starts a new day. */
    reads: number;
    writes: number;
    deletes: number;
    /** Null until Google measures a new database. */
    bytes: number | null;
    /** Time when the source was read, in Unix milliseconds. */
    asOf: number;
    /** True when the Worker had to use its saved answer after a source failure. */
    stale: boolean;
}

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

export function parseCloudUsage(value: unknown): CloudUsage | null {
    if (typeof value !== 'object' || value === null) return null;
    const {reads, writes, deletes, bytes, asOf} = value as Record<string, unknown>;
    if (
        !isCount(reads) ||
        !isCount(writes) ||
        !isCount(deletes) ||
        (bytes !== null && !isCount(bytes)) ||
        !isCount(asOf)
    ) {
        return null;
    }
    return {reads, writes, deletes, bytes, asOf, stale: false};
}

/** Null when the site has no access to the statistics (ADR-037). */
export async function loadCloudUsage(signal?: AbortSignal): Promise<CloudUsage | null> {
    try {
        const response = await fetch('/api/v1/cloud-usage', {signal});
        if (!response.ok) return null;
        const usage = parseCloudUsage(await response.json());
        return usage ? {...usage, stale: response.headers.get('X-Statistics-Stale') === 'true'} : null;
    } catch {
        return null;
    }
}
