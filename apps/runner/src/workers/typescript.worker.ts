import variant from '@jitl/quickjs-wasmfile-release-sync';
import wasmUrl from '@jitl/quickjs-wasmfile-release-sync/wasm?url';
import ts from 'typescript-browser';
import {lib, libName} from 'virtual:typescript-lib';
import {createJavaScript} from './javascript.ts';
import {startScriptWorker} from './script-worker.ts';
import {createTypeScript} from './typescript.ts';

startScriptWorker(
    'TypeScript',
    WebAssembly.compileStreaming(fetch(wasmUrl)).then(wasmModule =>
        createTypeScript(ts, lib, libName, createJavaScript(variant, wasmModule)),
    ),
);
