import {loadPyodide} from 'pyodide';
import {createDataPython} from '../../../../packages/python-kit/run-data.ts';
import charts from '../../../../packages/python-kit/lesson_charts.py?raw';
import lesson from '../../../../packages/python-kit/lesson_data.py?raw';
import type {ConsoleOutputTest} from '../../../../packages/runner-protocol/protocol.ts';
import {checkOutput, serve, type Outcome, type Request} from './check';
import {maxProducedLength, maxProducedLines} from './output-cap';
import harness from './python-harness.py?raw';
import {toExecution} from './python-result';

/** Set by vite.config.ts and by packages/python-kit/toolkit.ts. */
declare const __PYODIDE_URL__: string;
declare const __PYTHON_KIT_URL__: string;

const tables = import.meta.glob<string>('../../../../packages/python-kit/tables/*.csv', {
    query: '?raw',
    import: 'default',
    eager: true,
});

const runtimeStoppedMessage =
    'Программа остановила среду Python, поэтому среда запускается заново. ' +
    'Частая причина: слишком большая таблица или очень глубокая рекурсия.';

async function loadPackages(group: string): Promise<Uint8Array> {
    const response = await fetch(`${__PYTHON_KIT_URL__}${group}.zip`);
    if (!response.ok) throw new Error(`Python packages ${group}: HTTP ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
}

async function initialize() {
    const files = Object.fromEntries(Object.entries(tables).map(([path, text]) => [path.split('/').at(-1), text]));
    const limits = {max_length: maxProducedLength, max_lines: maxProducedLines};
    const python = createDataPython(
        await loadPyodide({indexURL: __PYODIDE_URL__}),
        {harness, lesson, charts, files, limits},
        loadPackages,
    );
    await python.prepare();
    return python;
}

const runtimeReady = initialize();
void runtimeReady.then(
    () => self.postMessage({type: 'startup-ready'}),
    error => {
        console.error('pandas did not start', error);
        self.postMessage({type: 'startup-failure'});
    },
);

async function execute(source: string, stdin: string) {
    const python = await runtimeReady;
    return toExecution(await python.run(source, stdin));
}

async function handle({action, source, stdin = '', tests = []}: Request): Promise<Outcome> {
    if (action === 'check') {
        const outputTests = tests.filter((test): test is ConsoleOutputTest => 'expectedStdout' in test);
        return checkOutput(source, outputTests, code => execute(code, stdin));
    }
    const {outcome, stdout, stderr, diagnostics, pictures} = await execute(source, stdin);
    return {
        status: outcome === 'completed' ? 'success' : outcome,
        stdout,
        stderr,
        diagnostics,
        tests: [],
        ...(pictures && {pictures}),
    };
}

serve(handle, 'pandas stopped', runtimeStoppedMessage);
