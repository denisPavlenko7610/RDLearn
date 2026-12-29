import {checkOutput, serve, type Execution, type Request} from './check';
import {capOutput, maxProducedLength, maxProducedLines, maxStdoutLength, maxStderrLength} from './output-cap';
import type {ConsoleOutputTest} from '../../../../packages/runner-protocol/protocol.ts';

export type ScriptResult = { outcome: Execution['outcome']; message?: string };
export type Interpreter = (source: string, write: (line: string) => void) => Promise<ScriptResult>;

export function startScriptWorker(language: string, runtime: Promise<Interpreter>) {
    void runtime.then(
        () => self.postMessage({type: 'startup-ready'}),
        () => self.postMessage({type: 'startup-failure'}),
    );

    async function execute(source: string): Promise<Execution> {
        let fullStdout = '';
        let lines = 0;
        let overflow = false;
        const result = await (await runtime)(source, line => {
            if (++lines > maxProducedLines || fullStdout.length + line.length + 1 > maxProducedLength) {
                overflow = true;
                throw new Error('Слишком много строк или символов в выводе.');
            }
            fullStdout += line + '\n';
        });
        const outcome = overflow ? 'runtime-error' : result.outcome;
        const message = capOutput(overflow ? 'Слишком много строк или символов в выводе.' : result.message ?? '', maxStderrLength);
        const line = Number(message.match(/:(\d+):/)?.[1] ?? 1);
        return {
            outcome, fullStdout, stdout: capOutput(fullStdout, maxStdoutLength),
            stderr: outcome === 'runtime-error' ? message : '',
            diagnostics: outcome === 'compile-error' ? [{
                id: language,
                line,
                column: 1,
                severity: 'Error',
                message
            }] : [],
        };
    }

    serve(async ({action, source, tests = []}: Request) => {
        if (action === 'check') {
            const outputTests = tests.filter((test): test is ConsoleOutputTest => 'expectedStdout' in test);
            if (!outputTests.length || outputTests.length !== tests.length) {
                return {
                    status: 'runtime-error',
                    stdout: '',
                    stderr: 'Для этого задания нужна проверка вывода.',
                    diagnostics: [],
                    tests: []
                };
            }
            return checkOutput(source, outputTests, execute);
        }
        const {outcome, stdout, stderr, diagnostics} = await execute(source);
        return {status: outcome === 'completed' ? 'success' : outcome, stdout, stderr, diagnostics, tests: []};
    }, language, 'Среда выполнения остановилась. Попробуй запустить код ещё раз.');
}