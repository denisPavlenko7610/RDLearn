import {parseAnalyticsConfig, type AnalyticsConfig} from './analytics-config.ts';

/** Null in a build without the counter. */
export const analyticsConfig = parseAnalyticsConfig(
    import.meta.env?.VITE_ANALYTICS_SRC,
    import.meta.env?.VITE_ANALYTICS_ID,
);

const storageKey = 'rdlearn.analytics';

type AnalyticsStorage = Pick<Storage, 'getItem' | 'setItem'>;

function getBrowserStorage(): AnalyticsStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        return undefined;
    }
}

export function readAnalyticsEnabled(storage: AnalyticsStorage | undefined = getBrowserStorage()): boolean {
    try {
        return storage?.getItem(storageKey) !== 'off';
    } catch {
        return true;
    }
}

export function saveAnalyticsEnabled(
    enabled: boolean,
    storage: AnalyticsStorage | undefined = getBrowserStorage(),
): void {
    try {
        storage?.setItem(storageKey, enabled ? 'on' : 'off');
    } catch {
        // The choice cannot be kept when browser storage is unavailable.
    }
}

export type AnalyticsHost = {
    readonly document: Pick<Document, 'createElement' | 'head'>;
    readonly location: Pick<Location, 'hostname' | 'pathname'>;
    readonly doNotTrack: string | null | undefined;
    readonly storage: AnalyticsStorage | undefined;
    readonly tracker: () => {track: (payload: Record<string, unknown>) => unknown} | undefined;
};

function getBrowserHost(): AnalyticsHost {
    return {
        document,
        location: window.location,
        doNotTrack: navigator.doNotTrack,
        storage: getBrowserStorage(),
        tracker: () => (window as unknown as {umami?: ReturnType<AnalyticsHost['tracker']>}).umami,
    };
}

function isAllowed(host: AnalyticsHost): boolean {
    return host.doNotTrack !== '1' && readAnalyticsEnabled(host.storage);
}

export function trackNavigation(
    config: AnalyticsConfig | null = analyticsConfig,
    host: AnalyticsHost | undefined = config ? getBrowserHost() : undefined,
): void {
    if (!config || !host || !isAllowed(host)) return;
    send(host, pageView(config, host));
}

function pageView(config: AnalyticsConfig, host: AnalyticsHost): Record<string, unknown> {
    return {website: config.websiteId, hostname: host.location.hostname, url: host.location.pathname};
}

function send(host: AnalyticsHost, payload: Record<string, unknown>): void {
    try {
        const sent = host.tracker()?.track(payload);
        if (sent instanceof Promise) sent.catch(() => {});
    } catch {
        // Analytics must not interrupt learning.
    }
}

/** The closed list of path events; true when the event carries a content ID. */
const eventsWithId = {
    lesson_open: true,
    exercise_passed: true,
    lesson_done: true,
    module_done: true,
    support_click: false,
} as const;

type EventName = keyof typeof eventsWithId;

export type AnalyticsEvent =
    | {name: Exclude<EventName, 'support_click'>; id: string}
    | {name: 'support_click'};

const contentId = /^[a-z0-9-]{1,64}$/;

function isKnownEvent(event: AnalyticsEvent): boolean {
    const {name, id, ...extra} = event as {name: string; id?: unknown};
    if (!Object.hasOwn(eventsWithId, name) || Object.keys(extra).length > 0) return false;
    return eventsWithId[name as EventName] ? typeof id === 'string' && contentId.test(id) : !('id' in event);
}

// Events that happen before the script has loaded, such as opening the first lesson.
const waiting = new WeakMap<AnalyticsHost['document'], Record<string, unknown>[]>();
const waitingLimit = 10;

export function trackEvent(
    event: AnalyticsEvent,
    config: AnalyticsConfig | null = analyticsConfig,
    host: AnalyticsHost | undefined = config ? getBrowserHost() : undefined,
): void {
    if (!config || !host || !isKnownEvent(event) || !isAllowed(host)) return;
    const payload = {
        ...pageView(config, host),
        name: event.name,
        ...('id' in event && {data: {id: event.id}}),
    };
    if (host.tracker()) {
        send(host, payload);
        return;
    }
    const queue = waiting.get(host.document) ?? [];
    if (queue.length < waitingLimit) waiting.set(host.document, [...queue, payload]);
}

/** A check awards XP only the first time, so a repeated pass sends nothing. */
export function trackCheck(
    awarded: {exercise: number; lesson: number; module: number},
    ids: {exercise: string; lesson: string; module: string},
    config: AnalyticsConfig | null = analyticsConfig,
    host: AnalyticsHost | undefined = config ? getBrowserHost() : undefined,
): void {
    if (awarded.exercise > 0) trackEvent({name: 'exercise_passed', id: ids.exercise}, config, host);
    if (awarded.lesson > 0) trackEvent({name: 'lesson_done', id: ids.lesson}, config, host);
    if (awarded.module > 0) trackEvent({name: 'module_done', id: ids.module}, config, host);
}

/** Loads the tracker and counts one page view. Failures stay silent: learning never depends on the counter. */
export function startAnalytics(
    config: AnalyticsConfig | null = analyticsConfig,
    host: AnalyticsHost | undefined = config ? getBrowserHost() : undefined,
): void {
    if (!config || !host || !isAllowed(host)) return;
    const script = host.document.createElement('script');
    script.async = true;
    script.src = config.scriptUrl;
    script.setAttribute('data-website-id', config.websiteId);
    script.setAttribute('data-host-url', config.hostUrl);
    // The tracker would send the whole address, the title and the referrer on its own.
    script.setAttribute('data-auto-track', 'false');
    script.setAttribute('data-do-not-track', 'true');
    script.onload = () => {
        trackNavigation(config, host);
        const queue = waiting.get(host.document) ?? [];
        waiting.delete(host.document);
        if (isAllowed(host)) queue.forEach(payload => send(host, payload));
    };
    host.document.head.appendChild(script);
}
