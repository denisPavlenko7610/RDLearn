const defaultRetryMs = 1_000;

/** `EventSource` over the `fetch` of the page: the one of the browser would go to the network. */
export class PageEventSource extends EventTarget {
    static readonly CONNECTING = 0;
    static readonly OPEN = 1;
    static readonly CLOSED = 2;
    readyState: number = PageEventSource.CONNECTING;
    onopen: ((event: Event) => void) | null = null;
    onmessage: ((event: MessageEvent) => void) | null = null;
    onerror: ((event: Event) => void) | null = null;
    readonly url: string;
    readonly #stop = new AbortController();
    #lastId = '';
    #retryMs = defaultRetryMs;

    constructor(url: string | URL) {
        super();
        this.url = String(url);
        void this.#listen();
    }

    close() {
        this.readyState = PageEventSource.CLOSED;
        this.#stop.abort();
    }

    #tell(event: Event) {
        this.dispatchEvent(event);
        if (event.type === 'open') this.onopen?.(event);
        if (event.type === 'message') this.onmessage?.(event as MessageEvent);
        if (event.type === 'error') this.onerror?.(event);
    }

    async #listen() {
        while (this.readyState !== PageEventSource.CLOSED) {
            try {
                if (!(await this.#read())) return this.#fail();
            } catch {
                // A lost connection is opened again, as in a browser.
            }
            if (this.#stop.signal.aborted) return;
            this.readyState = PageEventSource.CONNECTING;
            this.#tell(new Event('error'));
            await new Promise(done => setTimeout(done, this.#retryMs));
        }
    }

    #fail() {
        this.readyState = PageEventSource.CLOSED;
        this.#tell(new Event('error'));
    }

    /** Returns false when the answer is not a stream of events: a browser does not repeat such a request. */
    async #read(): Promise<boolean> {
        const headers: Record<string, string> = {Accept: 'text/event-stream'};
        if (this.#lastId) headers['Last-Event-ID'] = this.#lastId;
        const response = await fetch(this.url, {headers, signal: this.#stop.signal});
        if (!response.ok || !response.headers.get('Content-Type')?.startsWith('text/event-stream') || !response.body) {
            return false;
        }
        this.readyState = PageEventSource.OPEN;
        this.#tell(new Event('open'));
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        this.#stop.signal.addEventListener('abort', () => void reader.cancel().catch(() => {}), {once: true});
        let text = '';
        for (let part = await reader.read(); !part.done; part = await reader.read()) {
            const events = (text + part.value).split('\n\n');
            text = events.pop()!;
            events.forEach(event => this.#receive(event));
        }
        return true;
    }

    #receive(text: string) {
        const fields = {event: 'message', data: [] as string[]};
        for (const line of text.split('\n')) {
            const [, name, value] = /^(\w+): ?(.*)$/.exec(line) ?? [];
            if (name === 'data') fields.data.push(value);
            else if (name === 'event') fields.event = value;
            else if (name === 'id') this.#lastId = value;
            else if (name === 'retry') this.#retryMs = Number(value) || this.#retryMs;
        }
        if (!fields.data.length || this.readyState === PageEventSource.CLOSED) return;
        this.#tell(new MessageEvent(fields.event, {data: fields.data.join('\n'), lastEventId: this.#lastId}));
    }
}
