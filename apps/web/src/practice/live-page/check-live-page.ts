import type {PageGoal, PageProblem} from '../../../../../packages/live-page/goals.ts';
import {type LivePageKind} from '../../../../../packages/live-page/kinds.ts';
import {livePageChannel, type LivePageRequest} from '../../../../../packages/live-page/protocol.ts';
import type {RunnerResult} from '../../../../../packages/runner-protocol/protocol.ts';
import {livePageSandbox, livePageTarget, livePageUrl, readLivePageReply} from './live-page-frame.ts';

/** Long enough for the first download of a framework; an endless loop ends here as well. */
const checkLimit = 30_000;

function askFrame(
    id: string,
    kind: LivePageKind,
    source: string,
    goals: PageGoal[],
): Promise<(PageProblem | null)[] | null> {
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', livePageSandbox);
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.cssText = 'position: fixed; top: 0; left: -10000px; width: 800px; height: 900px; border: 0;';
    frame.src = livePageUrl;
    return new Promise((resolve) => {
        const finish = (problems: (PageProblem | null)[] | null) => {
            clearTimeout(timer);
            window.removeEventListener('message', listen);
            frame.remove();
            resolve(problems);
        };
        const listen = (event: MessageEvent<unknown>) => {
            const reply = readLivePageReply(event, frame);
            if (reply?.type === 'ready') {
                const request: LivePageRequest = {channel: livePageChannel, id, type: 'check', kind, source, goals};
                frame.contentWindow?.postMessage(request, livePageTarget);
            } else if (reply?.type === 'checked' && reply.id === id && reply.problems.length === goals.length) {
                finish(reply.problems);
            }
        };
        const timer = setTimeout(() => finish(null), checkLimit);
        window.addEventListener('message', listen);
        document.body.append(frame);
    });
}

/** Runs the code in a hidden frame, acts as the goals say and looks at the page after that. */
export async function checkLivePage(
    id: string,
    kind: LivePageKind,
    goals: PageGoal[],
    source: string,
    explain: (problem: PageProblem) => string,
): Promise<RunnerResult> {
    const started = performance.now();
    const problems = await askFrame(id, kind, source, goals);
    const tests = goals.map((goal, index) => {
        const problem = problems?.[index] ?? null;
        return {
            name: goal.id,
            passed: problems !== null && problem === null,
            expected: goal.title,
            actual: problem === null ? goal.title : explain(problem),
        };
    });
    return {
        id,
        status: problems === null ? 'timeout' : tests.every((test) => test.passed) ? 'passed' : 'failed-tests',
        stdout: '',
        stderr: '',
        diagnostics: [],
        tests: problems === null ? [] : tests,
        durationMs: Math.round(performance.now() - started),
    };
}
