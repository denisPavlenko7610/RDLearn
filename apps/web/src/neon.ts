/** Choices of the neon look. They are applied always and styled only when that look is on. */
export const neonOptions = {
    color: ['midnight', 'ocean', 'forest', 'ember', 'dusk', 'lavender'],
    city: ['normal', 'dim', 'bright'],
    panels: ['soft', 'white'],
} as const;

export type NeonSetting = keyof typeof neonOptions;
export type NeonValue<K extends NeonSetting> = (typeof neonOptions)[K][number];
export type NeonChoice = {[K in NeonSetting]: NeonValue<K>};

export const neonSettings = Object.keys(neonOptions) as NeonSetting[];

type NeonStorage = Pick<Storage, 'getItem' | 'setItem'>;
type NeonRoot = Pick<HTMLElement, 'dataset'>;

const datasetKeys = {color: 'neonColor', city: 'neonCity', panels: 'neonPanels'} as const;

function getBrowserStorage(): NeonStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        return undefined;
    }
}

/** The first value of a setting is its default. */
export function parseNeon<K extends NeonSetting>(setting: K, value: string | null | undefined): NeonValue<K> {
    const values: readonly NeonValue<K>[] = neonOptions[setting];
    return values.find(option => option === value) ?? values[0]!;
}

export function readNeon<K extends NeonSetting>(
    setting: K,
    storage: NeonStorage | undefined = getBrowserStorage(),
): NeonValue<K> {
    try {
        return parseNeon(setting, storage?.getItem('rdlearn.neon.' + setting));
    } catch {
        return parseNeon(setting, undefined);
    }
}

export function saveNeon<K extends NeonSetting>(
    setting: K,
    value: NeonValue<K>,
    storage: NeonStorage | undefined = getBrowserStorage(),
): void {
    try {
        storage?.setItem('rdlearn.neon.' + setting, value);
    } catch {
        // Keep the in-memory choice usable when browser storage is unavailable.
    }
}

export function applyNeon<K extends NeonSetting>(
    setting: K,
    value: NeonValue<K>,
    root: NeonRoot = document.documentElement,
): void {
    root.dataset[datasetKeys[setting]] = value;
}
