type StoryModeStorage = Pick<Storage, 'getItem' | 'setItem'>;

const storageKey = 'rdlearn.story-mode';

function getBrowserStorage(): StoryModeStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        return undefined;
    }
}

export function readStoryEnabled(storage: StoryModeStorage | undefined = getBrowserStorage()): boolean {
    try {
        const value = storage?.getItem(storageKey);
        return value === null || value === undefined || value !== 'false';
    } catch {
        return true;
    }
}

export function saveStoryEnabled(enabled: boolean, storage: StoryModeStorage | undefined = getBrowserStorage()): void {
    try {
        storage?.setItem(storageKey, String(enabled));
    } catch {
        // Keep the in-memory preference usable when browser storage is unavailable.
    }
}
