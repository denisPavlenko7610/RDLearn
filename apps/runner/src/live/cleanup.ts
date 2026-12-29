type Undo = () => void;
let undo: Undo[] = [];

/** What the previous run left behind: timers, listeners of the window, styles and elements. */
export function cleanPage() {
    for (const action of undo.splice(0).reverse()) {
        try {
            action();
        } catch {
            // The learner's own cleanup may fail; the next run must start anyway.
        }
    }
    document.head.querySelectorAll('style').forEach((style) => style.remove());
    document.body.replaceChildren();
    for (const element of [document.documentElement, document.body]) {
        for (const {name} of [...element.attributes]) if (name !== 'lang') element.removeAttribute(name);
    }
    localStorage.clear();
    sessionStorage.clear();
}

export function onClean(action: Undo) {
    undo.push(action);
}

/** Remembers timers and listeners so that `cleanPage` can stop them. */
export function trackLeftovers() {
    const {setTimeout, setInterval, requestAnimationFrame} = window;
    window.setTimeout = ((...args: Parameters<typeof setTimeout>) => {
        const id = setTimeout(...args);
        onClean(() => clearTimeout(id));
        return id;
    }) as typeof window.setTimeout;
    window.setInterval = ((...args: Parameters<typeof setInterval>) => {
        const id = setInterval(...args);
        onClean(() => clearInterval(id));
        return id;
    }) as typeof window.setInterval;
    window.requestAnimationFrame = (callback) => {
        const id = requestAnimationFrame(callback);
        onClean(() => cancelAnimationFrame(id));
        return id;
    };
    for (const target of [window, document]) {
        const add = target.addEventListener.bind(target);
        target.addEventListener = (type: string, listener: never, options?: boolean | AddEventListenerOptions) => {
            add(type, listener, options);
            onClean(() => target.removeEventListener(type, listener, options));
        };
    }
}

/** An opaque origin has no storage, and lessons about it need one that lives as long as the page. */
export function replaceStorage() {
    for (const name of ['localStorage', 'sessionStorage']) {
        const values = new Map<string, string>();
        const storage = {
            get length() {
                return values.size;
            },
            key: (index: number) => [...values.keys()][index] ?? null,
            getItem: (key: string) => values.get(String(key)) ?? null,
            setItem: (key: string, value: string) => void values.set(String(key), String(value)),
            removeItem: (key: string) => void values.delete(String(key)),
            clear: () => values.clear(),
        };
        Object.defineProperty(window, name, {configurable: true, value: storage});
    }
}
