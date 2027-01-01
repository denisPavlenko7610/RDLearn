/**
 * Visitors per month and how often they come (ADR-019). The browser keeps the dates itself
 * and reports only the step it made, without cookies or an identifier.
 */
import {readAnalyticsEnabled} from './analytics.ts';

/** True in the published static site: only it has the counter address. */
export const visitsCounted = import.meta.env?.VITE_VISIT_COUNTER === 'on';

export const visitsAddress = '/api/v1/visits';
const storageKey = 'rdlearn.visits';

export type VisitStep = 'new' | 'back' | 'few' | 'many';
type VisitState = {month: string; day: string; days: number};

export type MonthVisits = {month: string; once: number; few: number; many: number; returned: number};
export type VisitStatistics = {months: MonthVisits[]; asOf: number; stale: boolean};

/** `today` is a UTC date, YYYY-MM-DD. Null when this day is already counted. */
export function nextVisit(
    previous: VisitState | null,
    today: string,
): {state: VisitState; step: VisitStep | null} | null {
    if (previous?.day === today) return null;
    const month = today.slice(0, 7);
    if (previous?.month !== month) {
        return {state: {month, day: today, days: 1}, step: previous ? 'back' : 'new'};
    }
    const days = previous.days + 1;
    // The groups are 1 day, 2–4 days and 5 days or more.
    return {state: {month, day: today, days}, step: days === 2 ? 'few' : days === 5 ? 'many' : null};
}

export type VisitHost = {
    readonly storage: Pick<Storage, 'getItem' | 'setItem'> | undefined;
    readonly doNotTrack: string | null | undefined;
    readonly today: string;
    readonly send: (step: VisitStep) => Promise<unknown>;
};

function getBrowserHost(): VisitHost {
    let storage: Storage | undefined;
    try {
        storage = window.localStorage;
    } catch {
        storage = undefined;
    }
    return {
        storage,
        doNotTrack: navigator.doNotTrack,
        today: new Date().toISOString().slice(0, 10),
        send: step => fetch(visitsAddress, {method: 'POST', body: step, keepalive: true}),
    };
}

/** Failures stay silent: learning never depends on the counter. */
export function countVisit(
    enabled: boolean = visitsCounted,
    host: VisitHost | undefined = enabled ? getBrowserHost() : undefined,
): void {
    if (!enabled || !host?.storage || host.doNotTrack === '1' || !readAnalyticsEnabled(host.storage)) return;
    try {
        const saved = host.storage.getItem(storageKey);
        const visit = nextVisit(saved ? (JSON.parse(saved) as VisitState) : null, host.today);
        if (!visit) return;
        // Saved first: a browser that cannot remember would be counted again on every load.
        host.storage.setItem(storageKey, JSON.stringify(visit.state));
        if (visit.step) host.send(visit.step).catch(() => {});
    } catch {
        // A damaged or unavailable storage means this visit is not counted.
    }
}

/** Current and previous month, newest first; null when the counter is unavailable. */
export async function loadVisits(signal?: AbortSignal): Promise<VisitStatistics | null> {
    try {
        const response = await fetch(visitsAddress, {signal});
        if (!response.ok) return null;
        const {months, asOf} = (await response.json()) as {months: unknown; asOf: unknown};
        if (!Array.isArray(months) || !Number.isSafeInteger(asOf)) return null;
        return {months: months as MonthVisits[], asOf: asOf as number, stale: response.headers.get('X-Statistics-Stale') === 'true'};
    } catch {
        return null;
    }
}
