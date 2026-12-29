import type {RunnerResult} from '../../../../../packages/runner-protocol/protocol.ts';
import {defaultPageWidth, findPageProblem, type PageGoal, type PageProblem} from '../../../../../packages/live-page/goals.ts';
import {pageSandbox} from './page-sandbox.ts';

/** Pictures from other sites are blocked at once, so a page that is still loading is broken in some other way. */
const loadLimit = 5_000;
/** Out of sight, but laid out: a page with `display: none` has no sizes. */
const hiddenFrame = 'position: fixed; top: 0; left: -10000px; height: 900px; border: 0; visibility: hidden;';

async function openPage(source: string): Promise<HTMLIFrameElement> {
    const frame = document.createElement('iframe');
    frame.style.cssText = hiddenFrame;
    frame.setAttribute('sandbox', pageSandbox);
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.srcdoc = source;
    await new Promise<void>(resolve => {
        const timer = setTimeout(resolve, loadLimit);
        frame.addEventListener('load', () => {
            clearTimeout(timer);
            resolve();
        });
        document.body.append(frame);
    });
    return frame;
}

/** Draws the page in a hidden frame and looks at every goal, each at its own width. */
export async function checkPage(
    id: string,
    goals: readonly PageGoal[],
    source: string,
    explain: (problem: PageProblem) => string,
): Promise<RunnerResult> {
    const started = performance.now();
    const frame = await openPage(source);
    const tests = goals.map(goal => {
        frame.style.width = `${goal.width ?? defaultPageWidth}px`;
        // Styles in `vw` and media queries follow the new width only after the layout of the site itself.
        frame.getBoundingClientRect();
        const page = frame.contentDocument;
        const problem = page ? findPageProblem(goal, page) : ({kind: 'missing'} as const);
        return {
            name: goal.id,
            passed: problem === null,
            expected: goal.title,
            actual: problem === null ? goal.title : explain(problem),
        };
    });
    frame.remove();
    return {
        id,
        status: tests.every(test => test.passed) ? 'passed' : 'failed-tests',
        stdout: '',
        stderr: '',
        diagnostics: [],
        tests,
        durationMs: Math.round(performance.now() - started),
    };
}
