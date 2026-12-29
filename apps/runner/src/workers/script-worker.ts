import {checkOutput, serve, type Execution, type Request} from './check.ts';
import {capOutput, maxProducedLength, maxProducedLines, maxStdoutLength, maxStderrLength} from './output-cap.ts';
import type {ConsoleOutputTest} from '../../../../packages/runner-protocol/protocol.ts';

export type ScriptResult = {outcome: Execution['outcome']; message?: string; line?: number; column?: number};
/** What an SQL run needs besides the learner's code. */
export type ScriptData = {database?: string} & Pick<ConsoleOutputTest, 'setup' | 'query'>;
export type Interpreter = (
    source: string,
    write: (line: string, isError?: boolean) => void,
    data?: ScriptData,
) => Promise<ScriptResult>;

const overflowMessage = 'Слишком много строк или символов в выводе.';

export async function executeScript(
    language: string,
    interpreter: Interpreter,
    source: string,
    data?: ScriptData,
): Promise<Execution> {
    let fullStdout = '';
    let errors = '';
    let lines = 0;
    let produced = 0;
    let overflow = false;
    const result = await interpreter(
        source,
        (line, isError) => {
            produced += line.length + 1;
            if (++lines > maxProducedLines || produced > maxProducedLength) {
                overflow = true;
                throw new Error(overflowMessage);
            }
            if (isError) errors += line + '\n';
            else fullStdout += line + '\n';
        },
        data,
    );
    const outcome = overflow ? 'runtime-error' : result.outcome;
    const message = overflow ? overflowMessage : (result.message ?? '');
    const line = result.line ?? Number(message.match(/:(\d+):/)?.[1] ?? 1);
    return {
        outcome,
        fullStdout,
        stdout: capOutput(fullStdout, maxStdoutLength),
        stderr: capOutput(outcome === 'runtime-error' ? errors + message : errors, maxStderrLength),
        diagnostics:
            outcome === 'compile-error'
                ? [
                      {
                          id: language,
                          line,
                          column: result.column ?? 1,
                          severity: 'Error',
                          message: capOutput(message, maxStderrLength),
                      },
                  ]
                : [],
    };
}

export function startScriptWorker(language: string, runtime: Promise<Interpreter>) {
    void runtime.then(
        () => self.postMessage({type: 'startup-ready'}),
        () => self.postMessage({type: 'startup-failure'}),
    );

    serve(
        async ({action, source, database, tests = []}: Request) => {
            const interpreter = await runtime;
            if (action === 'check') {
                const outputTests = tests.filter((test): test is ConsoleOutputTest => 'expectedStdout' in test);
                if (!outputTests.length || outputTests.length !== tests.length) {
                    return {
                        status: 'runtime-error',
                        stdout: '',
                        stderr: 'Для этого задания нужна проверка вывода.',
                        diagnostics: [],
                        tests: [],
                    };
                }
                return checkOutput(source, outputTests, (code, {setup, query}) =>
                    executeScript(language, interpreter, code, {database, setup, query}),
                );
            }
            const execution = await executeScript(language, interpreter, source, {database});
            const {outcome, stdout, stderr, diagnostics} = execution;
            return {status: outcome === 'completed' ? 'success' : outcome, stdout, stderr, diagnostics, tests: []};
        },
        language,
        'Среда выполнения остановилась. Попробуй запустить код ещё раз.',
    );
}
