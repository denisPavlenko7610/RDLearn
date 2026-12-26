type LessonViewStorage = Pick<Storage, 'getItem' | 'setItem'>;

const storageKey = 'rdlearn.lesson-view';

function getBrowserStorage(): LessonViewStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        return undefined;
    }
}

/** A lesson is shown step by step unless the learner asked for the whole page. */
export function readWholeLesson(storage: LessonViewStorage | undefined = getBrowserStorage()): boolean {
    try {
        return storage?.getItem(storageKey) === 'whole';
    } catch {
        return false;
    }
}

export function saveWholeLesson(whole: boolean, storage: LessonViewStorage | undefined = getBrowserStorage()): void {
    try {
        storage?.setItem(storageKey, whole ? 'whole' : 'steps');
    } catch {
        // Keep the in-memory preference usable when browser storage is unavailable.
    }
}
