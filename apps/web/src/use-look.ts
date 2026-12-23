import {useCallback, useSyncExternalStore} from 'react';
import {applyLook, parseLook, saveLook, type Look} from './look';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

// main.tsx applies the stored look before the first render, so the root attribute is the source of truth.
function getSnapshot(): Look {
    return parseLook(document.documentElement.dataset.look);
}

export function useLook(): [Look, (look: Look) => void] {
    const look = useSyncExternalStore(subscribe, getSnapshot);
    const setLook = useCallback((nextLook: Look) => {
        applyLook(nextLook);
        saveLook(nextLook);
        listeners.forEach(listener => listener());
    }, []);
    return [look, setLook];
}
