// What the C# and Python workers share: the request, the check of console output and the reply.
import type {ConsoleOutputTest, RunnerTest} from '../../../../packages/runner-protocol/protocol.ts';
import type {WorkerResult} from './protocol';
import {findUnusableInput, replaceInputs} from './test-inputs';

export type Request = {id: string; action: 'run' | 'check'; source: string; stdin?: string; tests?: RunnerTest[]};
export type Execution = Pick<WorkerResult, 'stdout' | 'stderr' | 'diagnostics'> & {
    /** Output before it was shortened for display; comparisons need all of it. */
    fullStdout: string;
    outcome: 'completed' | 'compile-error' | 'runtime-error';
};
export type Outcome = Omit<WorkerResult, 'id' | 'durationMs'>;

/** Runs the program once per test and stops at the first failure. */
export async function checkOutput(
    source: string,
    tests: ConsoleOutputTest[],
    execute: (code: string) => Promise<Execution>,
): Promise<Outcome> {
    const changedInput = findUnusableInput(source, tests.flatMap((test) => test.replace ?? []));
    if (changedInput) {
        return {status: 'input-changed', changedInput, stdout: '', stderr: '', diagnostics: [], tests: []};
    }

    const normalizeNewlines = (value: string) => value.replace(/\r\n/g, '\n');
    const results: WorkerResult['tests'] = [];
    let first: Execution | undefined;
    for (const {name, expectedStdout, replace} of tests) {
        const execution = await execute(replaceInputs(source, replace ?? []));
        const {outcome, stdout, fullStdout, stderr, diagnostics} = execution;
        first ??= execution;
        const passed =
            outcome === 'completed' && normalizeNewlines(fullStdout) === normalizeNewlines(expectedStdout);
        // A program that fails as written has nothing to compare yet; with other data the learner needs to see which.
        if (outcome === 'completed' || replace) {
            results.push({
                name,
                passed,
                expected: expectedStdout,
                actual: stdout,
                ...(replace ? {input: replace.map(({to}) => to).join('\n')} : {}),
            });
        }
        if (!passed) {
            const status = outcome === 'completed' ? 'failed-tests' : outcome;
            return {status, stdout, stderr, diagnostics, tests: results};
        }
    }
    return {status: 'passed', stdout: first?.stdout ?? '', stderr: first?.stderr ?? '', diagnostics: [], tests: results};
}

export function serve(handle: (request: Request) => Promise<Outcome>, logLabel: string, stoppedMessage: string) {
    self.onmessage = async ({data: request}: MessageEvent<Request>) => {
        const start = performance.now();
        let outcome: Outcome;
        try {
            outcome = await handle(request);
        } catch (error) {
            // Exceptions of the program are part of its result. An error here means that the runtime itself stopped, for
            // example after endless recursion. It may hang or lose output later, so the frame has to replace this worker.
            console.error(logLabel, error);
            outcome = {
                status: 'runtime-error',
                stdout: '',
                stderr: stoppedMessage,
                diagnostics: [],
                tests: [],
                restartRequired: true,
            };
        }
        self.postMessage({...outcome, id: request.id, durationMs: Math.round(performance.now() - start)});
    };
}
