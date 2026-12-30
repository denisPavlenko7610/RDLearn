// What the workers of all languages share: the request, the check of console output and the reply.
import type {ConsoleOutputTest, RunnerTest} from '../../../../packages/runner-protocol/protocol.ts';
import type {WorkerResult} from './protocol.ts';
import {findUnusableInput, replaceInputs} from './test-inputs.ts';

export type Request = {id: string; action: 'run' | 'check'; source: string; stdin?: string; database?: string; tests?: RunnerTest[]};
export type Execution = Pick<WorkerResult, 'stdout' | 'stderr' | 'diagnostics' | 'pictures'> & {
    /** Output before it was shortened for display; comparisons need all of it. */
    fullStdout: string;
    outcome: 'completed' | 'compile-error' | 'runtime-error';
};
export type Outcome = Omit<WorkerResult, 'id' | 'durationMs'>;

/** Sorts the rows under the column names of every printed table. */
function sortRows(output: string): string {
    return output
        .split('\n\n')
        .map((table) => {
            const [columns, ...rows] = table.replace(/\n$/, '').split('\n');
            return [columns, ...rows.sort()].join('\n');
        })
        .join('\n\n');
}

/** Runs the program once per test and stops at the first failure. */
export async function checkOutput(
    source: string,
    tests: ConsoleOutputTest[],
    execute: (code: string, test: ConsoleOutputTest) => Promise<Execution>,
): Promise<Outcome> {
    const changedInput = findUnusableInput(source, tests.flatMap((test) => test.replace ?? []));
    if (changedInput) {
        return {status: 'input-changed', changedInput, stdout: '', stderr: '', diagnostics: [], tests: []};
    }

    const normalizeNewlines = (value: string) => value.replace(/\r\n/g, '\n');
    const results: WorkerResult['tests'] = [];
    let first: Execution | undefined;
    for (const test of tests) {
        const {name, replace, setup, requests, anyOrder} = test;
        const execution = await execute(replaceInputs(source, replace ?? []), test);
        const {outcome, stdout, fullStdout, stderr, diagnostics, pictures} = execution;
        first ??= execution;
        // When the order does not matter, the learner compares sorted rows too: otherwise order would look like a mistake.
        const arrange = (output: string) => (anyOrder ? sortRows(normalizeNewlines(output)) : normalizeNewlines(output));
        const passed = outcome === 'completed' && arrange(fullStdout) === arrange(test.expectedStdout);
        // A program that fails as written has nothing to compare yet; with other data the learner needs to see which.
        const input = [...(replace ?? []).map(({to}) => to), ...(setup ? [setup] : []), ...(requests ? [requests] : [])];
        if (outcome === 'completed' || replace || setup || (requests && results.length)) {
            results.push({
                name,
                passed,
                expected: anyOrder ? arrange(test.expectedStdout) : test.expectedStdout,
                actual: anyOrder ? arrange(stdout) : stdout,
                ...(input.length ? {input: input.join('\n')} : {}),
            });
        }
        if (!passed) {
            const status = outcome === 'completed' ? 'failed-tests' : outcome;
            return {status, stdout, stderr, diagnostics, tests: results, ...(pictures && {pictures})};
        }
    }
    return {
        status: 'passed',
        stdout: first?.stdout ?? '',
        stderr: first?.stderr ?? '',
        diagnostics: [],
        tests: results,
        ...(first?.pictures && {pictures: first.pictures}),
    };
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
