import {useCallback, useSyncExternalStore} from 'react';
import {applyTheme, saveTheme, type Theme} from './theme';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

// main.tsx applies the stored theme before the first render, so the root attribute is the source of truth.
function getSnapshot(): Theme {
    return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function useTheme(): [Theme, (theme: Theme) => void] {
    const theme = useSyncExternalStore(subscribe, getSnapshot);
    const setTheme = useCallback((nextTheme: Theme) => {
        applyTheme(nextTheme);
        saveTheme(nextTheme);
        listeners.forEach(listener => listener());
    }, []);
    return [theme, setTheme];
}
