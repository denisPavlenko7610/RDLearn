/**
 * Visit counter (CF-2383). The web app, the build headers and Program.cs follow the same rule.
 * Without both build variables there is no counter at all.
 */
export type AnalyticsConfig = {
    readonly scriptUrl: string;
    readonly websiteId: string;
    /** The tracker appends /api/send to this address. */
    readonly hostUrl: string;
    readonly collectUrl: string;
};

export function parseAnalyticsConfig(src: string | undefined, id: string | undefined): AnalyticsConfig | null {
    if (!src || !id) return null;
    // No query, fragment or characters that could split a Content-Security-Policy.
    if (!/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?\/[A-Za-z0-9._/-]+$/.test(src) || new URL(src).href !== src) {
        throw new Error('VITE_ANALYTICS_SRC must be a canonical HTTPS script address.');
    }
    if (!/^[A-Za-z0-9-]{1,64}$/.test(id)) throw new Error('VITE_ANALYTICS_ID must be a website ID.');
    const {origin} = new URL(src);
    // Umami Cloud serves the script and receives the data on different hosts.
    const hostUrl = origin === 'https://cloud.umami.is' ? 'https://gateway.umami.is' : origin;
    return {scriptUrl: src, websiteId: id, hostUrl, collectUrl: `${hostUrl}/api/send`};
}
