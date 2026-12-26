export type Theme = 'dark' | 'light';

type ThemeStorage = Pick<Storage, 'getItem' | 'setItem'>;
type ThemeRoot = Pick<HTMLElement, 'dataset'>;

const themeStorageKey = 'rdlearn.theme';

function getBrowserStorage(): ThemeStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        return undefined;
    }
}

export function readTheme(storage: ThemeStorage | undefined = getBrowserStorage()): Theme {
    try {
        return storage?.getItem(themeStorageKey) === 'light' ? 'light' : 'dark';
    } catch {
        return 'dark';
    }
}

export function saveTheme(theme: Theme, storage: ThemeStorage | undefined = getBrowserStorage()): void {
    try {
        storage?.setItem(themeStorageKey, theme);
    } catch {
        // Keep the in-memory theme usable when browser storage is unavailable.
    }
}

export function applyTheme(theme: Theme, root: ThemeRoot = document.documentElement): void {
    root.dataset.theme = theme;
}

export function toggleTheme(theme: Theme): Theme {
    return theme === 'dark' ? 'light' : 'dark';
}
