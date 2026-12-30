import variant from '@jitl/quickjs-wasmfile-release-sync';
import wasmUrl from '@jitl/quickjs-wasmfile-release-sync/wasm?url';
import nodeScripts from 'virtual:node-kit';
import {createJavaScript} from './javascript.ts';
import type {NodeKit} from './node-host.ts';
import {startScriptWorker} from './script-worker.ts';

const nodeKit: NodeKit = {
    read: async name => (await nodeScripts[name]()).default,
    async sqlite() {
        const [{default: initSqlJs}, {default: sqliteUrl}] = await Promise.all([
            import('sql.js'),
            import('sql.js/dist/sql-wasm-browser.wasm?url'),
        ]);
        return initSqlJs({locateFile: () => sqliteUrl});
    },
};

startScriptWorker(
    'JavaScript',
    WebAssembly.compileStreaming(fetch(wasmUrl)).then(wasmModule => {
        const run = createJavaScript(variant, wasmModule, nodeKit);
        return (source, write) => run(source, write);
    }),
);
