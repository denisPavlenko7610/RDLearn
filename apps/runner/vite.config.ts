import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {createRequire} from 'node:module';
import {defineConfig, loadEnv, type Plugin} from 'vite';
import wasmSharp from '@wasmsharp/vite-plugin';
import {fullRuntime} from './full-runtime.ts';
import {cspOrigin, pagesHeaders, runnerSecurityHeaders} from '../../tools/deployment/vite-headers.ts';

/** The version in the address lets the browser keep these files for good and still get an update. */
function pyodideBase() {
    const root = dirname(createRequire(import.meta.url).resolve('pyodide'));
    const {version} = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as { version: string };
    return `pyodide/${version}`;
}

/** Serves the Python runtime from the runner's own origin: CSP forbids a CDN. */
function pyodideAssets(): Plugin {
    const root = dirname(createRequire(import.meta.url).resolve('pyodide'));
    const base = pyodideBase();
    const files: Record<string, string> = {
        'pyodide.asm.mjs': 'text/javascript',
        'pyodide.asm.wasm': 'application/wasm',
        'python_stdlib.zip': 'application/zip',
        'pyodide-lock.json': 'application/json',
    };
    return {
        name: 'rdlearn-pyodide',
        configureServer(server) {
            server.middlewares.use(`/${base}`, (request, response, next) => {
                const name = request.url?.slice(1).split('?')[0] ?? '';
                if (!Object.hasOwn(files, name)) return next();
                response.setHeader('Content-Type', files[name]);
                response.end(readFileSync(resolve(root, name)));
            });
        },
        generateBundle() {
            for (const name of Object.keys(files)) {
                this.emitFile({type: 'asset', fileName: `${base}/${name}`, source: readFileSync(resolve(root, name))});
            }
        },
    };
}

export default defineConfig(({mode}) => {
    const appOrigin = cspOrigin(loadEnv(mode, process.cwd()).VITE_APP_ORIGIN, 'VITE_APP_ORIGIN');
    const headers = runnerSecurityHeaders(appOrigin);

    return {
        // The .NET runtime loader needs WasmSharp to serve its .wasm binary as an asset URL.
        plugins: [fullRuntime(), wasmSharp(), pyodideAssets(), pagesHeaders(headers, ['/assets/*', '/pyodide/*'])],
        define: {__PYODIDE_URL__: JSON.stringify(`/${pyodideBase()}/`)},
        resolve: {
            alias: [{
                find: 'https://unpkg.com/comlink/dist/esm/comlink.mjs',
                replacement: resolve(process.cwd(), '../../node_modules/comlink/dist/esm/comlink.mjs')
            }],
        },
        optimizeDeps: {noDiscovery: true, include: ['wasmoon']},
        // The Python worker is an ES module: Pyodide imports its own parts at run time.
        worker: {format: 'es', plugins: () => [fullRuntime()]},
        server: {port: 5174, strictPort: true},
        preview: {port: 4174, strictPort: true, headers},
        build: {sourcemap: false, target: 'esnext'},
    };
});