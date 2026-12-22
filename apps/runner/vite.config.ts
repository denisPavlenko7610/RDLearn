import {resolve} from 'node:path';
import {defineConfig, loadEnv} from 'vite';
import wasmSharp from '@wasmsharp/vite-plugin';
import {cspOrigin, pagesHeaders, runnerSecurityHeaders} from '../../tools/deployment/vite-headers.ts';

export default defineConfig(({mode}) => {
    const appOrigin = cspOrigin(loadEnv(mode, process.cwd()).VITE_APP_ORIGIN, 'VITE_APP_ORIGIN');
    const headers = runnerSecurityHeaders(appOrigin);

    return {
        // The .NET runtime loader needs WasmSharp to serve its .wasm binary as an asset URL.
        plugins: [wasmSharp(), pagesHeaders(headers)],
        resolve: {
            alias: [{
                find: 'https://unpkg.com/comlink/dist/esm/comlink.mjs',
                replacement: resolve(process.cwd(), '../../node_modules/comlink/dist/esm/comlink.mjs')
            }],
        },
        optimizeDeps: {noDiscovery: true, include: []},
        server: {port: 5174, strictPort: true},
        preview: {port: 4174, strictPort: true, headers},
        build: {sourcemap: false, target: 'esnext'},
    };
});
