import type {NetworkEntry} from '../../../../packages/live-page/protocol.ts';
import {PageEventSource} from './event-source.ts';
import type {SourceFile} from './files.ts';
import {runFiles, toScript} from './modules.ts';
import {SourceError} from './source-error.ts';

type Handler = (request: Request) => Response | Promise<Response>;

/** The address of the page: a frame without its own origin has none. */
const defaultSite = 'https://horizon.example';

type Answer = (request: Request) => Promise<Response>;
interface ServerOptions {
    /** The address that `/api/…` belongs to. */
    site?: string;
    /** Stands between the page and the server and may answer itself. */
    intercept?: (request: Request, next: Answer) => Promise<Response>;
}

/** Rejects as soon as the page cancels the request, even when the server is still busy. */
function untilAborted<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
    return new Promise((resolve, reject) => {
        const stop = () => reject(signal.reason);
        if (signal.aborted) return stop();
        signal.addEventListener('abort', stop, {once: true});
        work.then(resolve, reject).finally(() => signal.removeEventListener('abort', stop));
    });
}

/**
 * The file `server.ts` answers `fetch` and `EventSource` of the page: a frame has no network.
 * `Response.error()` means that the connection was lost. An exception is an error 500, as on a real server.
 * Returns a `fetch` that nobody intercepts.
 */
export function startServer(
    file: SourceFile,
    report: (entry: NetworkEntry) => void,
    {site = defaultSite, intercept = (request, next) => next(request)}: ServerOptions = {},
): typeof fetch {
    const {default: handler} = runFiles([file], item => toScript(item), {});
    if (typeof handler !== 'function') throw new SourceError('В server.ts не хватает export default функции.');
    let count = 0;

    async function answer(request: Request): Promise<Response> {
        try {
            return await (handler as Handler)(request);
        } catch (error) {
            console.error(error);
            return Response.json({title: 'Internal Server Error', status: 500}, {status: 500});
        }
    }

    const createFetch =
        (respond: Answer): typeof fetch =>
        async (input, init) => {
            const url = input instanceof Request ? input.url : new URL(input, `${site}/`).href;
            const request = input instanceof Request ? new Request(input, init) : new Request(url, init);
            const {pathname, search} = new URL(url);
            const entry = {number: ++count, method: request.method, path: pathname + search};
            const start = performance.now();
            const finish = (result: Pick<NetworkEntry, 'status' | 'failure'>) =>
                report({...entry, ...result, ms: Math.round(performance.now() - start)});
            report(entry);
            try {
                const response = await untilAborted(respond(request), request.signal);
                if (response.type === 'error') throw new TypeError('Failed to fetch');
                finish({status: response.status});
                return response;
            } catch (error) {
                finish({failure: request.signal.aborted ? 'aborted' : 'lost'});
                throw error;
            }
        };

    window.fetch = createFetch(request => intercept(request, answer));
    window.EventSource = PageEventSource as unknown as typeof EventSource;
    return createFetch(answer);
}
