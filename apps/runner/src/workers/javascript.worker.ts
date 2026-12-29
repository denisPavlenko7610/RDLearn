import variant from '@jitl/quickjs-wasmfile-release-sync';
import wasmUrl from '@jitl/quickjs-wasmfile-release-sync/wasm?url';
import {createJavaScript} from './javascript.ts';
import {startScriptWorker} from './script-worker.ts';

startScriptWorker(
    'JavaScript',
    WebAssembly.compileStreaming(fetch(wasmUrl)).then(wasmModule => {
        const run = createJavaScript(variant, wasmModule);
        return (source, write) => run(source, write);
    }),
);
