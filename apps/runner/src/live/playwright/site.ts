import {splitFiles, type SourceFile} from '../files.ts';
import {drawHtml, runModule, runOrdinary} from '../html-page.ts';
import {isServerFile} from '../server-file.ts';
import {SourceError} from '../source-error.ts';
import {realTimers} from './clock.ts';

/** Ready sites of the lessons: `baseURL: 'https://cafe.horizon.example'` opens `cafe.html`. */
const sites = import.meta.glob<string>('../../../../../packages/test-kit/sites/*.html', {
    query: '?raw',
    import: 'default',
});

export const defaultAddress = 'https://horizon.example';

export interface Site {
    page: string;
    server?: SourceFile;
    /** `no-total.cafe.horizon.example` is the same site with this fault; the page and the server read it as `fault`. */
    fault: string;
}

const split = (files: SourceFile[]): Pick<Site, 'page' | 'server'> => ({
    page: files.find(({name}) => name === 'page.html')?.source ?? '',
    server: files.find(isServerFile),
});

/** The page from the text of the lesson or a ready site with this address. */
export async function findSite(address: string, files: SourceFile[]): Promise<Site> {
    if (files.some(({name}) => name === 'page.html')) return {...split(files), fault: ''};
    const [name, fault = ''] = new URL(address).hostname
        .replace(/\.?horizon\.example$/, '')
        .split('.')
        .reverse();
    const load = sites[`../../../../../packages/test-kit/sites/${name}.html`];
    if (!load) {
        if (files.some(isServerFile)) return {...split(files), fault: ''};
        throw new SourceError(`page.goto: net::ERR_NAME_NOT_RESOLVED at ${address}`);
    }
    const {page, server} = split(splitFiles(await load(), 'page.html'));
    return {
        page,
        server: server && {...server, source: `const fault = ${JSON.stringify(fault)};\n${server.source}`},
        fault,
    };
}

/** Remembers the timers and the listeners of the page, because the next page must start without them. */
export class PageSlot {
    readonly #timers = new Set<number>();
    #listeners: (() => void)[] = [];

    constructor() {
        const {clearTimeout: stop} = realTimers;
        const remember =
            (start: typeof realTimers.setTimeout | typeof realTimers.setInterval) =>
            (action: TimerHandler, ...rest: unknown[]) => {
                const id = (start as (...args: unknown[]) => number)(action, ...rest);
                this.#timers.add(id);
                return id;
            };
        window.setTimeout = remember(realTimers.setTimeout) as typeof window.setTimeout;
        window.setInterval = remember(realTimers.setInterval) as typeof window.setInterval;
        window.clearTimeout = window.clearInterval = id => stop(id);
        for (const target of [window, document]) {
            const add = target.addEventListener.bind(target) as EventTarget['addEventListener'];
            target.addEventListener = (
                type: string,
                listener: EventListenerOrEventListenerObject | null,
                options?: AddEventListenerOptions | boolean,
            ) => {
                add(type, listener, options);
                this.#listeners.push(() => target.removeEventListener(type, listener as EventListener, options));
            };
        }
    }

    clear() {
        this.#timers.forEach(id => realTimers.clearTimeout(id));
        this.#timers.clear();
        this.#listeners.forEach(remove => remove());
        this.#listeners = [];
        for (const {name} of [...document.body.attributes]) document.body.removeAttribute(name);
        document.body.replaceChildren();
        document.head.querySelectorAll('style[data-page]').forEach(style => style.remove());
    }

    /** Draws the page and starts its scripts. It does not wait for their requests, and neither does a browser. */
    open({page, fault}: Site, path: string, onError: (error: unknown) => void) {
        this.clear();
        history.replaceState(null, '', path === '/' ? '#' : `#${path}`);
        const before = new Set(document.head.children);
        const {ordinary, modules, title} = drawHtml(page);
        for (const element of document.head.children) if (!before.has(element)) element.setAttribute('data-page', '');
        document.title = title;
        for (const script of ordinary) {
            try {
                runOrdinary(script);
            } catch (error) {
                onError(error);
            }
        }
        for (const script of modules) runModule(`const fault = ${JSON.stringify(fault)};\n${script}`).catch(onError);
        document.dispatchEvent(new Event('DOMContentLoaded', {bubbles: true}));
    }
}
