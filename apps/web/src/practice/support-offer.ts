/** The one line about support under a completed module (CF-2389). */
type OfferStorage = Pick<Storage, 'getItem' | 'setItem'>;

const storageKey = 'rdlearn.support-offer';
const quietPeriodMs = 90 * 24 * 60 * 60 * 1000;

interface OfferState {
    modules: string[];
    hiddenAt: number;
}

function getBrowserStorage(): OfferStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        return undefined;
    }
}

function readState(storage: OfferStorage): OfferState {
    try {
        const value = JSON.parse(storage.getItem(storageKey) ?? '{}') as Partial<OfferState> | null;
        return {
            modules: Array.isArray(value?.modules) ? value.modules : [],
            hiddenAt: Number(value?.hiddenAt) || 0,
        };
    } catch {
        return {modules: [], hiddenAt: 0};
    }
}

function writeState(storage: OfferStorage, state: OfferState): void {
    try {
        storage.setItem(storageKey, JSON.stringify(state));
    } catch {
        // A full storage must not interrupt learning.
    }
}

export function shouldShowSupportOffer(
    moduleId: string,
    {url, signInOffered}: {url: string; signInOffered: boolean},
    storage = getBrowserStorage(),
    now = Date.now(),
): boolean {
    // Without storage "not now" could not be kept, so nothing is offered.
    if (!url || signInOffered || !storage) return false;
    const {modules, hiddenAt} = readState(storage);
    return !modules.includes(moduleId) && !(hiddenAt > 0 && now - hiddenAt < quietPeriodMs);
}

export function markSupportOfferShown(moduleId: string, storage = getBrowserStorage()): void {
    if (!storage) return;
    const state = readState(storage);
    if (!state.modules.includes(moduleId)) writeState(storage, {...state, modules: [...state.modules, moduleId]});
}

/** After "not now" or following the link. */
export function snoozeSupportOffer(storage = getBrowserStorage(), now = Date.now()): void {
    if (storage) writeState(storage, {...readState(storage), hiddenAt: now});
}
