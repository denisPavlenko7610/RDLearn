import type {NetworkEntry} from '../../../../../packages/live-page/protocol.ts';
import type {SourceFile} from '../files.ts';
import {startServer} from '../server.ts';

export type UrlMatcher = string | RegExp | ((url: URL) => boolean);

/** `**` stands for anything, `*` for one part of the address, `{a,b}` for one of the words. */
function globToRegExp(glob: string): RegExp {
    const source = glob.replace(/\*\*\/?|\*|\{[^}]*\}|[.+?^$()|[\]\\]/g, part => {
        if (part.startsWith('**')) return '.*';
        if (part === '*') return '[^/]*';
        if (part.startsWith('{')) return `(?:${part.slice(1, -1).split(',').join('|')})`;
        return `\\${part}`;
    });
    return new RegExp(`^${source}$`);
}

export function matchesUrl(url: string, matcher: UrlMatcher, site: string): boolean {
    if (matcher instanceof RegExp) return matcher.test(url);
    if (typeof matcher === 'function') return matcher(new URL(url));
    const isWhole = /^(?:\w+:\/\/|\*)/.test(matcher);
    return globToRegExp(
        isWhole ? matcher : new URL(matcher, site).href.replaceAll('%7B', '{').replaceAll('%7D', '}'),
    ).test(url);
}

/** The request as a test sees it. The body is read ahead, because the test reads it without `await`. */
export interface SeenRequest {
    url(): string;
    method(): string;
    headers(): Record<string, string>;
    postData(): string | null;
    postDataJSON(): unknown;
}
async function seeRequest(request: Request): Promise<SeenRequest> {
    const body = request.method === 'GET' ? '' : await request.clone().text();
    return {
        url: () => request.url,
        method: () => request.method,
        headers: () => Object.fromEntries(request.headers),
        postData: () => body || null,
        postDataJSON: () => (body ? JSON.parse(body) : null),
    };
}

export class SeenResponse {
    readonly #response: Response;
    readonly #url: string;
    readonly #request?: SeenRequest;

    constructor(response: Response, url: string, request?: SeenRequest) {
        this.#response = response;
        this.#url = url;
        this.#request = request;
    }
    url = () => this.#url;
    status = () => this.#response.status;
    statusText = () => this.#response.statusText;
    ok = () => this.#response.ok;
    headers = () => Object.fromEntries(this.#response.headers);
    json = (): Promise<unknown> => this.#response.clone().json();
    text = () => this.#response.clone().text();
    request = () => this.#request;
}

export interface FulfillOptions {
    status?: number;
    json?: unknown;
    body?: string;
    headers?: Record<string, string>;
    contentType?: string;
    response?: SeenResponse;
}
type RouteHandler = (route: Route, request: SeenRequest) => unknown;

function toResponse({status, json, body, headers, contentType}: FulfillOptions, base?: Response): Response {
    const text = json === undefined ? (body ?? '') : JSON.stringify(json);
    const type = contentType ?? (json === undefined ? 'text/plain' : 'application/json');
    const code = status ?? base?.status ?? 200;
    return new Response(code === 204 ? null : text, {status: code, headers: {'content-type': type, ...headers}});
}

/** One caught request. Until the handler decides, the page waits. */
class Route {
    readonly #request: Request;
    readonly #seen: SeenRequest;
    readonly #next: (request: Request) => Promise<Response>;
    readonly #decide: (answer: Promise<Response> | 'fallback') => void;

    constructor(
        request: Request,
        seen: SeenRequest,
        next: (request: Request) => Promise<Response>,
        decide: (answer: Promise<Response> | 'fallback') => void,
    ) {
        this.#request = request;
        this.#seen = seen;
        this.#next = next;
        this.#decide = decide;
    }
    request = () => this.#seen;
    async fulfill(options: FulfillOptions = {}) {
        const {response, ...rest} = options;
        const body = response && rest.json === undefined && rest.body === undefined ? await response.text() : rest.body;
        this.#decide(
            Promise.resolve(
                toResponse({
                    ...rest,
                    body,
                    contentType: rest.contentType ?? response?.headers()['content-type'],
                    status: rest.status ?? response?.status(),
                }),
            ),
        );
    }
    async abort() {
        this.#decide(Promise.resolve(Response.error()));
    }
    async continue({
        method,
        headers,
        postData,
    }: {method?: string; headers?: Record<string, string>; postData?: string | object} = {}) {
        const body =
            postData === undefined ? undefined : typeof postData === 'string' ? postData : JSON.stringify(postData);
        this.#decide(this.#next(new Request(this.#request, {method, headers, body})));
    }
    async fallback() {
        this.#decide('fallback');
    }
    async fetch() {
        return new SeenResponse(await this.#next(this.#request.clone()), this.#request.url, this.#seen);
    }
}

type Listener = {onRequest?: (request: SeenRequest) => void; onResponse?: (response: SeenResponse) => void};

/** Requests of the page and of the test itself. */
export class Network {
    readonly site: string;
    /** `fetch` of the `request` fixture: `page.route` does not touch it. */
    readonly direct: typeof fetch;
    #routes: {matcher: UrlMatcher; handler: RouteHandler; left: number}[] = [];
    readonly #listeners = new Set<Listener>();
    #page = 0;

    constructor(server: SourceFile | undefined, site: string, report: (entry: NetworkEntry) => void) {
        this.site = site;
        this.direct = startServer(
            server ?? {
                name: 'server.js',
                source: 'export default () => new Response("Not Found", {status: 404});',
                firstLine: 0,
            },
            report,
            {site, intercept: (request, next) => this.#answer(request, next)},
        );
        const send = window.fetch;
        window.fetch = async (input, init) => {
            const page = this.#page;
            const result = await send(input, init).then(
                response => () => response,
                (error: unknown) => () => {
                    throw error;
                },
            );
            // The page that asked is gone: its code must not touch the new one.
            return page === this.#page ? result() : new Promise<Response>(() => {});
        };
    }

    async #answer(request: Request, next: (request: Request) => Promise<Response>): Promise<Response> {
        const seen = await seeRequest(request);
        this.#listeners.forEach(({onRequest}) => onRequest?.(seen));
        const response = await this.#pass(request, seen, next);
        const told = response.type === 'error' ? undefined : new SeenResponse(response.clone(), request.url, seen);
        if (told) this.#listeners.forEach(({onResponse}) => onResponse?.(told));
        return response;
    }

    async #pass(request: Request, seen: SeenRequest, next: (request: Request) => Promise<Response>): Promise<Response> {
        // The route that was added last comes first.
        for (const route of [...this.#routes].reverse()) {
            if (route.left < 1 || !matchesUrl(request.url, route.matcher, this.site)) continue;
            route.left--;
            const answer = await new Promise<Promise<Response> | 'fallback'>((resolve, reject) => {
                Promise.resolve(route.handler(new Route(request, seen, next, resolve), seen)).catch(reject);
            });
            if (answer !== 'fallback') return answer;
        }
        return next(request);
    }

    route(matcher: UrlMatcher, handler: RouteHandler, {times = Infinity} = {}) {
        this.#routes.push({matcher, handler, left: times});
    }
    unroute(matcher: UrlMatcher) {
        this.#routes = this.#routes.filter(route => String(route.matcher) !== String(matcher));
    }
    listen(listener: Listener) {
        this.#listeners.add(listener);
        return () => this.#listeners.delete(listener);
    }
    /** Another page opens: answers for the previous one get lost. */
    leavePage() {
        this.#page++;
    }
    /** A new test knows nothing about the previous one. */
    reset() {
        this.#routes = [];
        this.#listeners.clear();
        this.leavePage();
    }
}

interface CallOptions {
    data?: unknown;
    form?: Record<string, string | number | boolean>;
    params?: Record<string, string | number | boolean>;
    headers?: Record<string, string>;
}

/** The `request` fixture: a test talks to the server without a page. */
export function createRequest(network: Network, extraHeaders: Record<string, string> = {}) {
    const send =
        (method: string) =>
        async (path: string, {data, form, params, headers}: CallOptions = {}) => {
            const url = new URL(path, network.site);
            for (const [name, value] of Object.entries(params ?? {})) url.searchParams.set(name, String(value));
            const isText = typeof data === 'string';
            const type = form
                ? 'application/x-www-form-urlencoded'
                : data === undefined || isText
                  ? undefined
                  : 'application/json';
            const body = form
                ? new URLSearchParams(Object.entries(form).map(([name, value]) => [name, String(value)])).toString()
                : data === undefined || isText
                  ? (data as string | undefined)
                  : JSON.stringify(data);
            const response = await network.direct(url.href, {
                method,
                body,
                headers: {...(type && {'content-type': type}), ...extraHeaders, ...headers},
            });
            return new SeenResponse(response, url.href);
        };
    return {
        get: send('GET'),
        post: send('POST'),
        put: send('PUT'),
        patch: send('PATCH'),
        delete: send('DELETE'),
        head: send('HEAD'),
        fetch: (path: string, {method = 'GET', ...options}: CallOptions & {method?: string} = {}) =>
            send(method)(path, options),
        dispose: async () => {},
    };
}
