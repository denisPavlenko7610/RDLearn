import {pause, poll} from './clock.ts';
import {pressKey, typeText} from './input.ts';
import {Locator, type LocatorHost} from './locator.ts';
import {matchesUrl, SeenResponse, type Network, type SeenRequest, type UrlMatcher} from './network.ts';
import type {PageSlot, Site} from './site.ts';

/** The page of one test. There is only one window, so every new page takes the place of the previous one. */
interface PageHost extends LocatorHost {
    site: Site;
    slot: PageSlot;
    network: Network;
    clock: {
        useFakeTimers(): unknown;
        setSystemTime(value: Date | number | string): unknown;
        advanceTimersByTimeAsync(ms: number): Promise<unknown>;
    };
    timeout: number;
}

interface Dialog {
    type(): string;
    message(): string;
    accept(text?: string): Promise<void>;
    dismiss(): Promise<void>;
}
type Handlers = {
    dialog: (dialog: Dialog) => unknown;
    request: (request: SeenRequest) => unknown;
    response: (response: SeenResponse) => unknown;
    pageerror: (error: Error) => unknown;
    console: (line: {type(): string; text(): string}) => unknown;
};

const toMs = (value: number | string) =>
    typeof value === 'number' ? value : value.split(':').reduce((total, part) => total * 60 + Number(part), 0) * 1_000;

export class Page {
    readonly #host: PageHost;
    readonly #root: Locator;
    readonly #handlers: {[K in keyof Handlers]: Handlers[K][]} = {
        dialog: [],
        request: [],
        response: [],
        pageerror: [],
        console: [],
    };
    #isOpen = false;

    constructor(host: PageHost) {
        this.#host = host;
        this.#root = new Locator(host);
        host.network.listen({
            onRequest: request => this.#handlers.request.forEach(handler => handler(request)),
            onResponse: response => this.#handlers.response.forEach(handler => handler(response)),
        });
        window.alert = message => void this.#ask('alert', message, undefined);
        window.confirm = message => this.#ask('confirm', message, false) !== false;
        window.prompt = (message, text) => this.#ask('prompt', message, null, text) as string | null;
    }

    /** Playwright closes a window nobody waits for by itself. The handler must answer before its first `await`. */
    #ask(type: string, message: unknown, refused: unknown, text = ''): unknown {
        let answer = refused;
        const dialog: Dialog = {
            type: () => type,
            message: () => String(message ?? ''),
            accept: async (value = text) => void (answer = type === 'prompt' ? value : true),
            dismiss: async () => void (answer = refused),
        };
        this.#handlers.dialog.forEach(handler => handler(dialog));
        return answer;
    }

    on<K extends keyof Handlers>(event: K, handler: Handlers[K]) {
        if (!(event in this.#handlers)) throw new Error(`page.on('${event}') в уроках не работает.`);
        this.#handlers[event].push(handler);
        return this;
    }
    once<K extends keyof Handlers>(event: K, handler: Handlers[K]) {
        const once = ((value: never) => {
            this.#handlers[event] = this.#handlers[event].filter(item => item !== once) as never;
            return (handler as (value: never) => unknown)(value);
        }) as Handlers[K];
        return this.on(event, once);
    }
    tellError(error: unknown) {
        const real = error instanceof Error ? error : new Error(String(error));
        this.#handlers.pageerror.forEach(handler => handler(real));
        console.error(real);
    }
    tellConsole(type: string, text: string) {
        this.#handlers.console.forEach(handler => handler({type: () => type, text: () => text}));
    }

    #open(path: string) {
        const {network, slot, site} = this.#host;
        network.leavePage();
        slot.open(site, path, error => this.tellError(error));
        this.#isOpen = true;
    }
    goto(address: string) {
        return this.#host.log.run(`page.goto('${address}')`, async () => {
            const {network} = this.#host;
            const url = new URL(address, network.site);
            if (url.origin !== new URL(network.site).origin)
                throw new Error(`page.goto: net::ERR_NAME_NOT_RESOLVED at ${url.href}`);
            this.#open(url.pathname === '/' && url.hash ? url.hash.slice(1) : url.pathname + url.search);
            await pause(30);
            return new SeenResponse(new Response(null, {status: 200}), url.href);
        });
    }
    reload() {
        return this.#host.log.run('page.reload()', async () => {
            this.#open(this.#path());
            await pause(30);
        });
    }
    #path = () => decodeURIComponent(location.hash.slice(1)) || '/';
    url = () => (this.#isOpen ? new URL(this.#path(), this.#host.network.site).href : 'about:blank');
    title = async () => document.title;
    content = async () => document.body.innerHTML;

    getByRole: Locator['getByRole'] = (...args) => this.#root.getByRole(...args);
    getByText: Locator['getByText'] = (...args) => this.#root.getByText(...args);
    getByLabel: Locator['getByLabel'] = (...args) => this.#root.getByLabel(...args);
    getByPlaceholder: Locator['getByPlaceholder'] = (...args) => this.#root.getByPlaceholder(...args);
    getByAltText: Locator['getByAltText'] = (...args) => this.#root.getByAltText(...args);
    getByTitle: Locator['getByTitle'] = (...args) => this.#root.getByTitle(...args);
    getByTestId: Locator['getByTestId'] = (...args) => this.#root.getByTestId(...args);
    locator: Locator['locator'] = (...args) => this.#root.locator(...args);

    readonly keyboard = {
        press: (key: string) =>
            this.#host.log.run(`page.keyboard.press('${key}')`, async () => {
                pressKey(document.activeElement ?? document.body, key);
                await pause(0);
            }),
        type: (text: string) =>
            this.#host.log.run(`page.keyboard.type('${text}')`, () =>
                typeText((document.activeElement ?? document.body) as HTMLElement, text),
            ),
    };

    readonly clock = {
        install: async ({time}: {time?: Date | number | string} = {}) => {
            this.#host.clock.useFakeTimers();
            if (time !== undefined) this.#host.clock.setSystemTime(time);
        },
        fastForward: (time: number | string) =>
            this.#host.log.run(`page.clock.fastForward(${typeof time === 'string' ? `'${time}'` : time})`, async () => {
                await this.#host.clock.advanceTimersByTimeAsync(toMs(time));
            }),
        runFor: (time: number | string) => this.clock.fastForward(time),
        setFixedTime: async (time: Date | number | string) => {
            this.#host.clock.useFakeTimers();
            this.#host.clock.setSystemTime(time);
        },
    };

    async route(...args: Parameters<Network['route']>) {
        this.#host.network.route(...args);
    }
    async unroute(matcher: UrlMatcher) {
        this.#host.network.unroute(matcher);
    }

    /** The wait starts at once, so it can be put before the click that sends the request. */
    #waitForMessage<T>(name: string, timeout: number, listen: (done: (value: T) => void) => () => void): Promise<T> {
        let found: {value: T} | undefined;
        const stop = listen(value => (found ??= {value}));
        return poll(() => found, timeout).then(result => {
            stop();
            if (result) return result.value;
            const error = new Error(`page.${name}: Timeout ${timeout}ms exceeded.`);
            error.name = 'TimeoutError';
            throw error;
        });
    }
    waitForResponse(wanted: UrlMatcher | ((response: SeenResponse) => boolean), {timeout = this.#host.timeout} = {}) {
        const {network} = this.#host;
        const isWanted = (response: SeenResponse) =>
            typeof wanted === 'function'
                ? (wanted as (response: SeenResponse) => boolean)(response)
                : matchesUrl(response.url(), wanted, network.site);
        return this.#waitForMessage<SeenResponse>('waitForResponse', timeout, done =>
            network.listen({onResponse: response => void (isWanted(response) && done(response))}),
        );
    }
    waitForRequest(wanted: UrlMatcher | ((request: SeenRequest) => boolean), {timeout = this.#host.timeout} = {}) {
        const {network} = this.#host;
        const isWanted = (request: SeenRequest) =>
            typeof wanted === 'function'
                ? (wanted as (request: SeenRequest) => boolean)(request)
                : matchesUrl(request.url(), wanted, network.site);
        return this.#waitForMessage<SeenRequest>('waitForRequest', timeout, done =>
            network.listen({onRequest: request => void (isWanted(request) && done(request))}),
        );
    }
    waitForEvent<K extends keyof Handlers>(
        event: K,
        {timeout = this.#host.timeout} = {},
    ): Promise<Parameters<Handlers[K]>[0]> {
        return this.#waitForMessage(`waitForEvent('${event}')`, timeout, done => {
            this.once(event, done as Handlers[K]);
            return () => {};
        });
    }
    async waitForURL(matcher: UrlMatcher, {timeout = this.#host.timeout} = {}) {
        const {site} = this.#host.network;
        if (!(await poll(() => matchesUrl(this.url(), matcher, site) || undefined, timeout)))
            throw new Error(
                `page.waitForURL: Timeout ${timeout}ms exceeded.\nwaiting for navigation to ${String(matcher)}, now ${this.url()}`,
            );
    }
    waitForTimeout(ms: number) {
        return this.#host.log.run(`page.waitForTimeout(${ms})`, () => pause(ms));
    }
    async waitForLoadState() {
        await pause(0);
    }
    async evaluate<T, A>(action: (value: A) => T, value: A) {
        return action(value);
    }
    async setViewportSize() {
        throw new Error('Размер окна в уроке один. В настоящем Playwright эта строка работает.');
    }
    async screenshot() {
        throw new Error('Снимки в уроке не делаются. В настоящем Playwright эта строка работает.');
    }
}
