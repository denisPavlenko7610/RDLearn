import {resolve} from 'node:path';
import {defineConfig, loadEnv} from 'vite';
import wasmSharp from '@wasmsharp/vite-plugin';
import {cspOrigin, pagesHeaders} from '../../tools/deployment/vite-headers.ts';

export default defineConfig(({mode}) => {
    const appOrigin = cspOrigin(loadEnv(mode, process.cwd()).VITE_APP_ORIGIN, 'VITE_APP_ORIGIN');
    const headers = {
        'Content-Security-Policy': `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors ${appOrigin}`,
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
    };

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