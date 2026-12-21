import {messages} from '../../locales/index.ts';

export const progressQuotaExceededMessage = messages.storage.quotaExceeded;

export function isQuotaExceededError(error: unknown): boolean {
    const pending: unknown[] = [error];
    const visited = new Set<object>();

    while (pending.length > 0) {
        const current = pending.pop();
        if (typeof current !== 'object' || current === null || visited.has(current)) continue;
        visited.add(current);
        if (Array.isArray(current)) {
            pending.push(...current);
            continue;
        }

        const details = current as {
            name?: unknown;
            inner?: unknown;
            cause?: unknown;
            failures?: unknown;
            errors?: unknown;
        };
        if (details.name === 'QuotaExceededError') return true;
        pending.push(details.inner, details.cause, details.failures, details.errors);
    }

    return false;
}

export function getProgressStorageErrorMessage(error: unknown, fallback: string): string {
    return isQuotaExceededError(error) ? progressQuotaExceededMessage : fallback;
}
