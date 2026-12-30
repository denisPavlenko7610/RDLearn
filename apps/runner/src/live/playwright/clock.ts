/** The timers of the browser itself: the page and fake clocks replace the ones in `window`. */
export const realTimers = {
    setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
    setInterval: window.setInterval.bind(window),
};
export const pause = (ms: number) => new Promise<void>(resolve => realTimers.setTimeout(resolve, ms));

const pollMs = 20;
/** Browsers slow down hidden frames, so a few looks pass even after the time is up. */
const leastLooks = 12;

/** Looks again and again until `look` returns something or the time is up. */
export async function poll<T>(look: () => T | undefined, timeout: number): Promise<T | undefined> {
    const end = performance.now() + timeout;
    for (let count = 1; ; count++) {
        const found = look();
        if (found !== undefined) return found;
        if (performance.now() >= end && count >= leastLooks) return undefined;
        await pause(pollMs);
    }
}
