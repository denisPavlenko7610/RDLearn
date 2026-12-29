const storageKey = 'rdlearn.unlocked';
/** The whole direction is open. */
export const allCourses = '*';

function readAll(): Record<string, unknown> {
    try {
        const saved: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? '{}');
        return typeof saved === 'object' && saved !== null ? (saved as Record<string, unknown>) : {};
    } catch {
        return {};
    }
}

/** Courses that the learner opened ahead of the order. */
export function readUnlocked(trackId: string): string[] {
    const saved = readAll()[trackId];
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
}

export function saveUnlocked(trackId: string, ids: readonly string[]): void {
    try {
        window.localStorage.setItem(storageKey, JSON.stringify({...readAll(), [trackId]: ids}));
    } catch {
        // The courses stay open until the page is closed.
    }
}
