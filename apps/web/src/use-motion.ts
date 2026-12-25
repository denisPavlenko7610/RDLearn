import {useCallback, useSyncExternalStore} from 'react';
import {applyMotion, saveMotionEnabled} from './motion';

const listeners = new Set<() => void>();

function getReducedMotionQuery() {
    return window.matchMedia('(prefers-reduced-motion: reduce)');
}

function subscribe(listener: () => void) {
    const query = getReducedMotionQuery();
    listeners.add(listener);
    query.addEventListener('change', listener);
    document.addEventListener('visibilitychange', listener);
    return () => {
        listeners.delete(listener);
        query.removeEventListener('change', listener);
        document.removeEventListener('visibilitychange', listener);
    };
}

// main.tsx applies the stored choice before the first render, so the root attribute is the source of truth.
function getMotionEnabled(): boolean {
    return document.documentElement.dataset.motion !== 'off';
}

/** The learner's own choice, for the settings page. */
export function useMotionSetting(): [boolean, (enabled: boolean) => void] {
    const enabled = useSyncExternalStore(subscribe, getMotionEnabled);
    const setEnabled = useCallback((nextEnabled: boolean) => {
        applyMotion(nextEnabled);
        saveMotionEnabled(nextEnabled);
        listeners.forEach(listener => listener());
    }, []);
    return [enabled, setEnabled];
}

/** False when the setting or the system asks for less motion. */
export function isMotionAllowed(): boolean {
    return getMotionEnabled() && !getReducedMotionQuery().matches;
}

/** True while something may move on its own: motion is allowed and the tab is visible. */
export function useIdleMotion(): boolean {
    return useSyncExternalStore(
        subscribe,
        () => isMotionAllowed() && !document.hidden,
        () => false,
    );
}
