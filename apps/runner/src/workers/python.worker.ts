import {loadPyodide} from 'pyodide';
import {checkOutput, serve, type Execution, type Outcome, type Request} from './check';
import {maxProducedLength, maxProducedLines} from './output-cap';
import {toExecution, type PythonResult} from './python-result';
import type {ConsoleOutputTest} from '../../../../packages/runner-protocol/protocol.ts';
import harness from './python-harness.py?raw';
import loop from './python-loop.py?raw';

/** Set by vite.config.ts. */
declare const __PYODIDE_URL__: string;

const runtimeStoppedMessage =
    'Программа остановила среду Python, поэтому среда запускается заново. ' +
    'Частая причина: очень глубокая рекурсия или слишком большие данные.';

type RunProgram = ((source: string, stdin: string) => {toJs(options: object): PythonResult; destroy(): void}) & {
    destroy(): void;
};

async function initialize(): Promise<RunProgram> {
    const pyodide = await loadPyodide({indexURL: __PYODIDE_URL__});
    const globals = pyodide.toPy({max_length: maxProducedLength, max_lines: maxProducedLines});
    pyodide.runPython(loop, {globals});
    pyodide.runPython(harness, {globals});
    return globals.get('run_in_new_folder');
}

const runtimeReady = initialize();
void runtimeReady.then(
    () => self.postMessage({type: 'startup-ready'}),
    error => {
        console.error('Python runtime did not start', error);
        self.postMessage({type: 'startup-failure'});
    },
);

async function execute(source: string, stdin: string): Promise<Execution> {
    const runProgram = await runtimeReady;
    const proxy = runProgram(source, stdin);
    const result = proxy.toJs({dict_converter: Object.fromEntries});
    proxy.destroy();
    return toExecution(result);
}

async function handle({action, source, stdin = '', tests = []}: Request): Promise<Outcome> {
    if (action === 'check') {
        const outputTests = tests.filter((test): test is ConsoleOutputTest => 'expectedStdout' in test);
        return checkOutput(source, outputTests, code => execute(code, stdin));
    }
    const {outcome, stdout, stderr, diagnostics} = await execute(source, stdin);
    return {status: outcome === 'completed' ? 'success' : outcome, stdout, stderr, diagnostics, tests: []};
}

serve(handle, 'Python runtime stopped', runtimeStoppedMessage);
