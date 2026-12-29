import {findPageProblem, type PageGoal, type PageProblem} from '../../../../packages/live-page/goals.ts';
import {type LivePageKind} from '../../../../packages/live-page/kinds.ts';
import {isLivePageRequest, livePageChannel, type LivePageReply} from '../../../../packages/live-page/protocol.ts';
import {isSourceWithinLimit} from '../frame/source-limit';
import {cleanPage, replaceStorage, trackLeftovers} from './cleanup.ts';
import {showHtml} from './html-page.ts';
import {SourceError} from './source-error.ts';
import {doStep, settle} from './steps.ts';

const appOrigin = import.meta.env.VITE_APP_ORIGIN || (import.meta.env.DEV ? 'http://127.0.0.1:5173' : '');
type Unsent<T> = T extends unknown ? Omit<T, 'channel'> : never;

const site = parent;
function report(reply: Unsent<LivePageReply>) {
    site.postMessage({...reply, channel: livePageChannel}, appOrigin);
}

/** The request whose code is on the page now. */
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

async function show(kind: LivePageKind, source: string) {
    cleanPage();
    failure = undefined;
    try {
        // Only the framework of the lesson is downloaded.
        if (kind === 'react') (await import('./react-page.ts')).showReact(source, fail);
        else if (kind === 'vue') (await import('./vue-page.ts')).showVue(source, fail);
        else await showHtml(source);
    } catch (error) {
        fail(error);
    }
}

async function checkGoal(goal: PageGoal, kind: LivePageKind, source: string): Promise<PageProblem | null> {
    await show(kind, source);
    await settle();
    for (const step of goal.steps ?? []) {
        if (failure !== undefined) break;
        if (!(await doStep(step))) return {kind: 'step', step};
    }
    return failure === undefined ? findPageProblem(goal, document) : {kind: 'error', message: failure};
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

window.addEventListener('error', (event) => fail(event.error ?? event.message));
window.addEventListener('unhandledrejection', (event) => fail(event.reason));
// A link or a form would replace the lesson's page with an error of the browser.
window.addEventListener('submit', (event) => event.preventDefault());
window.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (link && !link.getAttribute('href')!.startsWith('#')) event.preventDefault();
});
new ResizeObserver(() => {
    report({type: 'height', height: Math.ceil(document.documentElement.getBoundingClientRect().height)});
}).observe(document.documentElement);

let queue = Promise.resolve();
window.addEventListener('message', (event: MessageEvent<unknown>) => {
    if (event.source !== site || event.origin !== appOrigin || !isLivePageRequest(event.data)) return;
    const request = event.data;
    if (!isSourceWithinLimit(request.source)) return;
    // Runs share one document, so they go one after another.
    queue = queue.then(async () => {
        current = request.id;
        if (request.type === 'show') return show(request.kind, request.source);
        const problems: (PageProblem | null)[] = [];
        for (const goal of request.goals) problems.push(await checkGoal(goal, request.kind, request.source));
        report({type: 'checked', id: request.id, problems});
    });
});

replaceStorage();
trackLeftovers();
report({type: 'ready'});
