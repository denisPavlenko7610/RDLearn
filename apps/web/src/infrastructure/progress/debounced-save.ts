type TimerHandle = ReturnType<typeof setTimeout>;
type Schedule = (callback: () => void, delayMs: number) => TimerHandle;
type Cancel = (handle: TimerHandle) => void;

export function createDebouncedSave<T>(
    save: (value: T) => void,
    delayMs = 500,
    scheduleTimer: Schedule = (callback, delay) => setTimeout(callback, delay),
    cancelTimer: Cancel = handle => clearTimeout(handle),
): {schedule: (value: T) => () => void; flush: () => void} {
    let pending: TimerHandle | undefined;
    let latest: T | undefined;
    return {
        flush() {
            if (pending === undefined) return;
            cancelTimer(pending);
            pending = undefined;
            const value = latest as T;
            latest = undefined;
            void save(value);
        },
        schedule(value) {
            latest = value;
            if (pending !== undefined) cancelTimer(pending);
            const handle = scheduleTimer(() => {
                if (pending !== handle) return;
                pending = undefined;
                void save(value);
            }, delayMs);
            pending = handle;
            return () => {
                if (pending !== handle) return;
                cancelTimer(handle);
                pending = undefined;
                latest = undefined;
            };
        },
    };
}
