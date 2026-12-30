import {loadPyodide} from 'pyodide';
import {createWebPython} from '../../../../packages/python-kit/run.ts';
import server from '../../../../packages/python-kit/lesson_server.py?raw';
import type {ConsoleOutputTest} from '../../../../packages/runner-protocol/protocol.ts';
import {checkOutput, serve, type Outcome, type Request} from './check';
import {maxProducedLength, maxProducedLines} from './output-cap';
import harness from './python-harness.py?raw';
import {toExecution} from './python-result';

/** Set by vite.config.ts and by packages/python-kit/toolkit.ts. */
declare const __PYODIDE_URL__: string;
declare const __PYTHON_KIT_URL__: string;

const runtimeStoppedMessage =
    'Программа остановила среду Python, поэтому среда запускается заново. ' +
    'Частая причина: очень глубокая рекурсия или слишком большие данные.';

async function loadPackages(group: string): Promise<Uint8Array> {
    const response = await fetch(`${__PYTHON_KIT_URL__}${group}.zip`);
    if (!response.ok) throw new Error(`Python packages ${group}: HTTP ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
}

async function initialize() {
    const limits = {max_length: maxProducedLength, max_lines: maxProducedLines};
    const python = createWebPython(
        await loadPyodide({indexURL: __PYODIDE_URL__}),
        {harness, server, limits},
        loadPackages,
    );
    await python.prepare();
    return python;
}

const runtimeReady = initialize();
void runtimeReady.then(
    () => self.postMessage({type: 'startup-ready'}),
    error => {
        console.error('FastAPI did not start', error);
        self.postMessage({type: 'startup-failure'});
    },
);

async function execute(source: string, requests = '') {
    const python = await runtimeReady;
    return toExecution(await python.run(source, requests));
}

async function handle({action, source, stdin, tests = []}: Request): Promise<Outcome> {
    if (action === 'check') {
        const outputTests = tests.filter((test): test is ConsoleOutputTest => 'expectedStdout' in test);
        return checkOutput(source, outputTests, (code, {requests}) => execute(code, requests));
    }
    const {outcome, stdout, stderr, diagnostics} = await execute(source, stdin);
    return {status: outcome === 'completed' ? 'success' : outcome, stdout, stderr, diagnostics, tests: []};
}

serve(handle, 'FastAPI stopped', runtimeStoppedMessage);
