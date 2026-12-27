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
    readonly tracker: () => {track: (payload: Record<string, string>) => unknown} | undefined;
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
    try {
        const sent = host.tracker()?.track({
            website: config.websiteId,
            hostname: host.location.hostname,
            url: host.location.pathname,
        });
        if (sent instanceof Promise) sent.catch(() => {});
    } catch {
        // Analytics must not interrupt navigation.
    }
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
    };
    host.document.head.appendChild(script);
}
