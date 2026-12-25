/** Visual style of the site, chosen separately from the light or dark theme. */
export const looks = ['anime', 'manga', 'neon', 'classic'] as const;

export type Look = (typeof looks)[number];

type LookStorage = Pick<Storage, 'getItem' | 'setItem'>;
type LookRoot = Pick<HTMLElement, 'dataset'>;

const lookStorageKey = 'rdlearn.look';
const defaultLook: Look = 'anime';

function getBrowserStorage(): LookStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        return undefined;
    }
}

export function parseLook(value: string | null | undefined): Look {
    return looks.find(look => look === value) ?? defaultLook;
}

export function readLook(storage: LookStorage | undefined = getBrowserStorage()): Look {
    try {
        return parseLook(storage?.getItem(lookStorageKey));
    } catch {
        return defaultLook;
    }
}

export function saveLook(look: Look, storage: LookStorage | undefined = getBrowserStorage()): void {
    try {
        storage?.setItem(lookStorageKey, look);
    } catch {
        // Keep the in-memory look usable when browser storage is unavailable.
    }
}

export function applyLook(look: Look, root: LookRoot = document.documentElement): void {
    root.dataset.look = look;
}
