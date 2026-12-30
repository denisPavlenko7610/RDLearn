/** What the live page can draw. `html` is a page with its own scripts, `playwright` is tests that press the buttons of a page. */
export const livePageKinds = ['html', 'react', 'vue', 'angular', 'playwright'] as const;
export type LivePageKind = (typeof livePageKinds)[number];

export function isLivePageKind(value: unknown): value is LivePageKind {
    return livePageKinds.some(kind => kind === value);
}
