type MotionStorage = Pick<Storage, 'getItem' | 'setItem'>;
type MotionRoot = Pick<HTMLElement, 'dataset'>;

const storageKey = 'rdlearn.motion';

function getBrowserStorage(): MotionStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        return undefined;
    }
}

/** Motion is on unless the learner turned it off. The system preference is respected separately. */
export function readMotionEnabled(storage: MotionStorage | undefined = getBrowserStorage()): boolean {
    try {
        return storage?.getItem(storageKey) !== 'off';
    } catch {
        return true;
    }
}

export function saveMotionEnabled(enabled: boolean, storage: MotionStorage | undefined = getBrowserStorage()): void {
    try {
        storage?.setItem(storageKey, enabled ? 'on' : 'off');
    } catch {
        // Keep the in-memory preference usable when browser storage is unavailable.
    }
}

/** index.css stops every animation and transition while the attribute is "off". */
export function applyMotion(enabled: boolean, root: MotionRoot = document.documentElement): void {
    root.dataset.motion = enabled ? 'on' : 'off';
}
