import type {PageGoal, PageProblem} from '../../../../../packages/live-page/goals.ts';
import {type LivePageKind} from '../../../../../packages/live-page/kinds.ts';
import {livePageChannel, type LivePageRequest} from '../../../../../packages/live-page/protocol.ts';
import type {RunnerResult} from '../../../../../packages/runner-protocol/protocol.ts';
import {livePageSandbox, livePageTarget, livePageUrl, readLivePageReply} from './live-page-frame.ts';

/** Long enough for the first download of a framework; an endless loop ends here as well. */
const checkLimit = 30_000;

/** One frame for one goal: timers and unfinished requests of a previous run would spoil the next one. */
function askFrame(
    id: string,
    kind: LivePageKind,
    source: string,
    goal: PageGoal,
): Promise<PageProblem | null | 'timeout'> {
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', livePageSandbox);
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    // Invisible but inside the window: browsers slow down the timers of frames that are scrolled away.
    frame.style.cssText =
        'position: fixed; top: 0; left: 0; z-index: -1; width: 800px; height: 900px; border: 0; opacity: 0; pointer-events: none;';
    frame.src = livePageUrl;
    return new Promise(resolve => {
        const finish = (problem: PageProblem | null | 'timeout') => {
            clearTimeout(timer);
            window.removeEventListener('message', listen);
            frame.remove();
            resolve(problem);
        };
        const listen = (event: MessageEvent<unknown>) => {
            const reply = readLivePageReply(event, frame);
            if (reply?.type === 'ready') {
                const request: LivePageRequest = {channel: livePageChannel, id, type: 'check', kind, source, goal};
                frame.contentWindow?.postMessage(request, livePageTarget);
            } else if (reply?.type === 'checked' && reply.id === id) {
                finish(reply.problem);
            }
        };
        const timer = setTimeout(() => finish('timeout'), checkLimit);
        window.addEventListener('message', listen);
        document.body.append(frame);
    });
}

const change = (source: string, {replace = []}: PageGoal) =>
    replace.reduce((text, {from, to}) => text.replaceAll(from, () => to), source);

/** Runs the code in hidden frames, acts as the goals say and looks at the page after that. */
export async function checkLivePage(
    id: string,
    kind: LivePageKind,
    goals: PageGoal[],
    source: string,
    explain: (problem: PageProblem) => string,
): Promise<RunnerResult> {
    const started = performance.now();
    const problems = await Promise.all(goals.map(goal => askFrame(id, kind, change(source, goal), goal)));
    const timedOut = problems.includes('timeout');
    const tests = goals.map((goal, index) => {
        const problem = problems[index];
        const passed = problem === null;
        return {
            name: goal.id,
            passed,
            expected: goal.title,
            actual: passed || problem === 'timeout' ? goal.title : explain(problem),
        };
    });
    return {
        id,
        status: timedOut ? 'timeout' : tests.every(test => test.passed) ? 'passed' : 'failed-tests',
        stdout: '',
        stderr: '',
        diagnostics: [],
        tests: timedOut ? [] : tests,
        durationMs: Math.round(performance.now() - started),
    };
}
