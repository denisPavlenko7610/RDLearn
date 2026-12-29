/** An opaque origin has no storage, and lessons about it need one that lives as long as the page. */
export function replaceStorage() {
    // Reading a cookie here throws, and Angular looks for one before every POST request.
    Object.defineProperty(document, 'cookie', {configurable: true, value: '', writable: true});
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
