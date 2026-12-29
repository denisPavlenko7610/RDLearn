import type {ProgressDatabase} from '../progress/database.ts';

type PromptStorage = Pick<Storage, 'getItem' | 'setItem'>;

const storageKey = 'rdlearn.sign-in-dismissed';
const quietPeriodMs = 7 * 24 * 60 * 60 * 1000;

/** Pages where the learner reads or writes code: nothing may cover them. */
const workingPage = /^\/(?:practice\/[^/]+|playground|learn\/[^/]+\/[^/]+)$/;

function getBrowserStorage(): PromptStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        return undefined;
    }
}

export function shouldOfferSignIn(path: string, storage = getBrowserStorage(), now = Date.now()): boolean {
    if (workingPage.test(path.replace(/\/+$/, ''))) return false;
    try {
        const dismissedAt = Number(storage?.getItem(storageKey) ?? 0);
        return !(now - dismissedAt < quietPeriodMs);
    } catch {
        return true;
    }
}

/** A newcomer has nothing to keep yet, so the window waits for the first finished lesson or task. */
export async function hasProgressToKeep(
    database: Pick<ProgressDatabase, 'lessonProgress' | 'exerciseProgress'>,
): Promise<boolean> {
    const isDone = ({completedAt}: {completedAt?: number}) => completedAt !== undefined;
    const [lesson, exercise] = await Promise.all([
        database.lessonProgress.filter(isDone).first(),
        database.exerciseProgress.filter(isDone).first(),
    ]);
    return Boolean(lesson ?? exercise);
}

let offerVisible = false;

/** Lets other suggestions stay silent while the sign-in window is open. */
export function setSignInOfferVisible(visible: boolean): void {
    offerVisible = visible;
}

export function isSignInOfferVisible(): boolean {
    return offerVisible;
}

export function dismissSignInOffer(storage = getBrowserStorage(), now = Date.now()): void {
    try {
        storage?.setItem(storageKey, String(now));
    } catch {
        // The offer closes for this page and may appear again on the next one.
    }
}
