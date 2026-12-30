import {findPageProblem, type PageGoal, type PageProblem} from '../../../../packages/live-page/goals.ts';
import {type LivePageKind} from '../../../../packages/live-page/kinds.ts';
import {
    isLivePageRequest,
    livePageChannel,
    type LivePageReply,
    type NetworkEntry,
} from '../../../../packages/live-page/protocol.ts';
import {isSourceWithinLimit} from '../frame/source-limit';
import {splitFiles, type SourceFile} from './files.ts';
import {markFocus} from './focus-mark.ts';
import {showHtml} from './html-page.ts';
import {isServerFile} from './server-file.ts';
import {SourceError} from './source-error.ts';
import {doStep, settle} from './steps.ts';
import {replaceStorage} from './storage.ts';

const appOrigin = import.meta.env.VITE_APP_ORIGIN || (import.meta.env.DEV ? 'http://127.0.0.1:5173' : '');
type Unsent<T> = T extends unknown ? Omit<T, 'channel'> : never;

const site = parent;
function report(reply: Unsent<LivePageReply>) {
    site.postMessage({...reply, channel: livePageChannel}, appOrigin);
}

/** The request that this page serves. */
let current = '';
/** The first error of this run; later ones usually follow from it. */
let failure: string | undefined;

function fail(error: unknown) {
    if (failure !== undefined) return;
    failure =
        error instanceof SourceError
            ? error.message
            : error instanceof Error
              ? `${error.name}: ${error.message}`
              : String(error);
    report({type: 'error', id: current, message: failure, line: error instanceof SourceError ? error.line : undefined});
}

/** What an error of the page means. A test of Playwright goes on after it, as a browser does. */
let failPage = fail;

async function show(kind: LivePageKind, text: string, isShown: boolean) {
    try {
        if (kind === 'playwright') {
            const {runPlaywright} = await import('./playwright/index.ts');
            await runPlaywright(text, {isShown, report: tellRequest, onPageError: listener => (failPage = listener)});
            return;
        }
        const server = splitFiles(text, 'page').find(isServerFile);
        const source = server ? withoutLines(text, server) : text;
        if (server) (await import('./server.ts')).startServer(server, tellRequest);
        // Only the framework of the lesson is downloaded.
        if (kind === 'react') (await import('./react-page.ts')).showReact(source, fail);
        else if (kind === 'vue') (await import('./vue-page.ts')).showVue(source, fail);
        else if (kind === 'angular') await (await import('./angular-page.ts')).showAngular(source, fail);
        else await showHtml(source);
    } catch (error) {
        fail(error);
    }
}

/** Empty lines take the place of the server, so the other lines keep their numbers. */
function withoutLines(text: string, {source, firstLine}: SourceFile): string {
    const lines = text.replaceAll('\r\n', '\n').split('\n');
    const count = source.split('\n').length + 1;
    return lines.fill('', firstLine - 1, firstLine - 1 + count).join('\n');
}

const maxPathText = 200;
function tellRequest(entry: NetworkEntry) {
    report({type: 'network', id: current, entry: {...entry, path: entry.path.slice(0, maxPathText)}});
}

const maxExtraWait = 2_000;
const retryPause = 100;

async function checkGoal(goal: PageGoal, kind: LivePageKind, source: string): Promise<PageProblem | null> {
    await show(kind, source, false);
    await settle();
    for (const step of goal.steps ?? []) {
        if (failure !== undefined) break;
        if (!(await doStep(step))) return {kind: 'step', step};
    }
    let problem = findPageProblem(goal, document);
    // Browsers slow down the timers of hidden frames, so a goal that ends with waiting gets more time.
    const end = performance.now() + (goal.steps?.at(-1)?.startsWith('wait ') ? maxExtraWait : 0);
    while (problem && failure === undefined && performance.now() < end) {
        await doStep(`wait ${retryPause}`);
        problem = findPageProblem(goal, document);
    }
    return failure === undefined ? problem : {kind: 'error', message: failure};
}

function describeValue(value: unknown): string {
    if (typeof value === 'string') return value;
    if (value instanceof Error) return `${value.name}: ${value.message}`;
    if (typeof value !== 'object' || value === null) return String(value);
    try {
        return JSON.stringify(value) ?? String(value);
    } catch {
        return String(value);
    }
}

const maxConsoleText = 2_000;
for (const name of ['log', 'info', 'warn', 'error'] as const) {
    const original = console[name].bind(console);
    console[name] = (...values: unknown[]) => {
        original(...values);
        report({type: 'console', id: current, text: values.map(describeValue).join(' ').slice(0, maxConsoleText)});
    };
}

/** Notes of the browser itself, such as a late ResizeObserver. WebKit hides their text from a frame without an origin. */
const isBrowserNote = ({error, message}: ErrorEvent) =>
    !error && /^(?:Script error\.|ResizeObserver loop)/.test(message);
window.addEventListener('error', event => {
    if (!isBrowserNote(event)) failPage(event.error ?? event.message);
});
window.addEventListener('unhandledrejection', event => failPage(event.reason));
// A link or a form would replace the lesson's page with an error of the browser.
window.addEventListener('submit', event => event.preventDefault());
window.addEventListener('click', event => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (link && !link.getAttribute('href')!.startsWith('#')) event.preventDefault();
});
new ResizeObserver(() => {
    report({type: 'height', height: Math.ceil(document.documentElement.getBoundingClientRect().height)});
}).observe(document.documentElement);

window.addEventListener('message', (event: MessageEvent<unknown>) => {
    if (current || event.source !== site || event.origin !== appOrigin || !isLivePageRequest(event.data)) return;
    const request = event.data;
    if (!isSourceWithinLimit(request.source)) return;
    current = request.id;
    if (request.type === 'show') {
        void show(request.kind, request.source, true);
        return;
    }
    void checkGoal(request.goal, request.kind, request.source).then(problem =>
        report({type: 'checked', id: request.id, problem}),
    );
});

replaceStorage();
markFocus();
report({type: 'ready'});
