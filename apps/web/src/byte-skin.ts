/** Colours of Byte that the learner can choose. The first one is the default; byte-dragon.css paints the others. */
export const byteSkins = ['classic', 'night', 'ocean', 'forest', 'gold', 'lavender'] as const;

export type ByteSkin = (typeof byteSkins)[number];

type SkinStorage = Pick<Storage, 'getItem' | 'setItem'>;
type SkinRoot = Pick<HTMLElement, 'dataset'>;

const storageKey = 'rdlearn.byte';

function getBrowserStorage(): SkinStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        return undefined;
    }
}

export function readByteSkin(storage = getBrowserStorage()): ByteSkin {
    try {
        const saved = storage?.getItem(storageKey);
        return byteSkins.find(skin => skin === saved) ?? byteSkins[0];
    } catch {
        return byteSkins[0];
    }
}

export function saveByteSkin(skin: ByteSkin, storage = getBrowserStorage()): void {
    try {
        storage?.setItem(storageKey, skin);
    } catch {
        // The choice still holds until the page is closed.
    }
}

export function applyByteSkin(skin: ByteSkin, root: SkinRoot = document.documentElement): void {
    root.dataset.byte = skin;
}
