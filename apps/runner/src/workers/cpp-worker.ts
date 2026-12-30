import * as clang from 'virtual:clang';
import {toolkitFiles, compilerModule, type SystemFiles} from '../../../../packages/cpp-kit/files.ts';
import {unpackTree, type Tree} from '../../../../packages/cpp-kit/resources.ts';
import type {Dialect} from '../../../../packages/cpp-kit/arguments.ts';
import {checkOutput, serve} from './check.ts';
import {createCpp} from './cpp.ts';
import type {ConsoleOutputTest} from '../../../../packages/runner-protocol/protocol.ts';

/** Set by vite.config.ts. */
declare const __CPP_URL__: string;
declare const __UNREAL_URL__: string;

/** The files are packed by the build, so that no server has to know how. */
async function open(address: string, type = 'application/octet-stream'): Promise<Response> {
    const response = await fetch(address);
    if (!response.ok || !response.body) throw new Error(`${address}: ${response.status}`);
    return new Response(response.body.pipeThrough(new DecompressionStream('gzip')), {headers: {'Content-Type': type}});
}

const openTree = async (address: string) =>
    unpackTree(new Uint8Array(await (await open(address)).arrayBuffer()));

/** One load for everybody who asks; after a failure the next one tries again. */
function once(load: () => Promise<Tree>): () => Promise<Tree> {
    let result: Promise<Tree> | undefined;
    return () =>
        (result ??= load().catch(error => {
            result = undefined;
            throw error;
        }));
}

async function initialize(dialect: Dialect) {
    const [compiler, system] = await Promise.all([
        WebAssembly.compileStreaming(open(__CPP_URL__ + toolkitFiles.compiler, 'application/wasm')),
        openTree(__CPP_URL__ + toolkitFiles.system) as Promise<SystemFiles>,
    ]);
    const small = await Promise.all(
        Object.entries(system.modules).map(async ([name, bytes]) => [name, await WebAssembly.compile(bytes)] as const),
    );
    clang.resources.modules = {[compilerModule]: compiler, ...Object.fromEntries(small)};
    clang.resources.usr = system.usr;
    let headers: Tree | undefined;
    // The first program can be built already, and the next ones will be built faster.
    const loadHeaders = once(async () => (headers = await openTree(__CPP_URL__ + toolkitFiles.headers)));
    // Only the lessons about Unreal Engine need the model of the engine; it stands on the ready headers.
    const openEngine = once(async () => {
        const [engine, ready] = await Promise.all([openTree(__UNREAL_URL__), loadHeaders()]);
        return {...engine, ...ready};
    });
    return {run: createCpp({clang, readyHeaders: () => headers}, dialect, openEngine), loadHeaders};
}

export function startCppWorker(dialect: Dialect) {
    const runtime = initialize(dialect);
    void runtime.then(
        ({loadHeaders}) => {
            self.postMessage({type: 'startup-ready'});
            if (dialect === 'cpp') loadHeaders().catch(error => console.warn('Ready headers did not load', error));
        },
        error => {
            console.error('Clang did not start', error);
            self.postMessage({type: 'startup-failure'});
        },
    );

    serve(
        async ({action, source, stdin = '', tests = []}) => {
            const {run} = await runtime;
            if (action === 'check') {
                const outputTests = tests.filter((test): test is ConsoleOutputTest => 'expectedStdout' in test);
                return checkOutput(source, outputTests, code => run(code, stdin));
            }
            const {outcome, stdout, stderr, diagnostics} = await run(source, stdin);
            return {status: outcome === 'completed' ? 'success' : outcome, stdout, stderr, diagnostics, tests: []};
        },
        'Clang stopped',
        'Компилятор остановился и запускается заново. Попробуй ещё раз.',
    );
}
