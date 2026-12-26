export const pauseAfterMs = 30 * 60 * 1000;
/** A longer silence is not counted as studying. */
const idleMs = 5 * 60 * 1000;
/** After a break this long the next action starts a new sitting. */
const newSittingMs = 30 * 60 * 1000;

export interface Sitting {
    activeMs: number;
    lastActiveAt: number;
    offered: boolean;
}

type SittingStorage = Pick<Storage, 'getItem' | 'setItem'>;

const storageKey = 'rdlearn.sitting';

function getBrowserStorage(): SittingStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.sessionStorage;
    } catch {
        return undefined;
    }
}

export function continueSitting(sitting: Sitting | undefined, now: number): Sitting {
    const silence = sitting ? now - sitting.lastActiveAt : 0;
    if (!sitting || silence > newSittingMs) return {activeMs: 0, lastActiveAt: now, offered: false};
    const added = silence > 0 && silence <= idleMs ? silence : 0;
    return {...sitting, activeMs: sitting.activeMs + added, lastActiveAt: now};
}

export function shouldOfferPause(sitting: Sitting, moduleCompleted: boolean): boolean {
    return !sitting.offered && (moduleCompleted || sitting.activeMs >= pauseAfterMs);
}

function readSitting(storage: SittingStorage | undefined): Sitting | undefined {
    try {
        const saved = JSON.parse(storage?.getItem(storageKey) ?? 'null') as Partial<Sitting> | null;
        return Number.isFinite(saved?.activeMs) && Number.isFinite(saved?.lastActiveAt)
            ? {activeMs: saved!.activeMs!, lastActiveAt: saved!.lastActiveAt!, offered: saved!.offered === true}
            : undefined;
    } catch {
        return undefined;
    }
}

function writeSitting(sitting: Sitting, storage: SittingStorage | undefined): void {
    try {
        storage?.setItem(storageKey, JSON.stringify(sitting));
    } catch {
        // Without storage the pause is simply not offered.
    }
}

export function noteActivity(now = Date.now(), storage = getBrowserStorage()): void {
    writeSitting(continueSitting(readSitting(storage), now), storage);
}

/** True at most once per sitting. The caller asks only when a result is on screen. */
export function takePauseOffer(moduleCompleted: boolean, now = Date.now(), storage = getBrowserStorage()): boolean {
    const sitting = continueSitting(readSitting(storage), now);
    const offer = storage !== undefined && shouldOfferPause(sitting, moduleCompleted);
    writeSitting({...sitting, offered: sitting.offered || offer}, storage);
    return offer;
}

/** Counts time with actions on the page; returns the unsubscribe function. */
export function trackActivity(): () => void {
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
    const note = () => noteActivity();
    for (const event of events) window.addEventListener(event, note, {capture: true, passive: true});
    return () => {
        for (const event of events) window.removeEventListener(event, note, {capture: true});
    };
}
