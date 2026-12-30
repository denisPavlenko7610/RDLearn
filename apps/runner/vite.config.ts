import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {createRequire} from 'node:module';
import {defineConfig, loadEnv, type Plugin} from 'vite';
import {dotnetAssets, dotnetBase, dotnetEditions} from './dotnet-assets.ts';
import {readTypeScriptLib, typeScriptLibName} from './typescript-lib.ts';
import {nodeKit} from '../../packages/node-kit/bundle.ts';
import {cppKit} from '../../packages/cpp-kit/toolkit.ts';
import {unrealKit} from '../../packages/unreal-kit/toolkit.ts';
import {pythonKit} from '../../packages/python-kit/toolkit.ts';
import {
    cspOrigin,
    livePagePath,
    livePageSecurityHeaders,
    pagesHeaders,
    runnerSecurityHeaders,
} from '../../tools/deployment/vite-headers.ts';

/** The version in the address lets the browser keep these files for good and still get an update. */
function pyodideBase() {
    const root = dirname(createRequire(import.meta.url).resolve('pyodide'));
    const {version} = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as {version: string};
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

/** The declarations of the language library become one module: the compiler has no disk to read them from. */
function typeScriptLib(): Plugin {
    const id = 'virtual:typescript-lib';
    return {
        name: 'rdlearn-typescript-lib',
        resolveId: name => (name === id ? `\0${id}` : undefined),
        load: name =>
            name === `\0${id}`
                ? `export const libName = ${JSON.stringify(typeScriptLibName)};\nexport const lib = ${JSON.stringify(readTypeScriptLib())};`
                : undefined,
    };
}

/** The live page has its own policy in the local preview too. */
function livePagePreview(headers: Record<string, string>): Plugin {
    return {
        name: 'rdlearn-live-page-preview',
        configurePreviewServer(server) {
            server.middlewares.use((request, response, next) => {
                if (request.url?.startsWith(livePagePath)) {
                    const setHeader = response.setHeader.bind(response);
                    response.setHeader = (name, value) => setHeader(name, headers[name] ?? value);
                }
                next();
            });
        },
    };
}

export default defineConfig(({mode}) => {
    const appOrigin = cspOrigin(loadEnv(mode, process.cwd()).VITE_APP_ORIGIN, 'VITE_APP_ORIGIN');
    const dotnet = dotnetBase('dotnet');
    const dotnetWeb = dotnetBase('dotnet-web');
    const headers = runnerSecurityHeaders(appOrigin);
    const livePage = livePageSecurityHeaders(appOrigin);
    // The live page has no origin of its own, so its scripts are requests from a stranger.
    const openAssets = {'Access-Control-Allow-Origin': '*'};

    return {
        plugins: [
            dotnetAssets(dotnet, dotnetEditions.dotnet),
            dotnetAssets(dotnetWeb, dotnetEditions['dotnet-web']),
            pyodideAssets(),
            livePagePreview(livePage),
            typeScriptLib(),
            nodeKit(),
            cppKit(),
            unrealKit(),
            pythonKit(),
            pagesHeaders(headers, ['/assets/*', '/dotnet/*', '/dotnet-web/*', '/pyodide/*', '/cpp/*', '/unreal/*', '/python-kit/*'], {
                [`${livePagePath}*`]: livePage,
                '/assets/*': openAssets,
            }),
        ],
        define: {
            __DOTNET_URL__: JSON.stringify(`/${dotnet}/`),
            __DOTNET_WEB_URL__: JSON.stringify(`/${dotnetWeb}/`),
            __PYODIDE_URL__: JSON.stringify(`/${pyodideBase()}/`),
            __VUE_OPTIONS_API__: true,
            __VUE_PROD_DEVTOOLS__: false,
            __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
        },
        optimizeDeps: {
            noDiscovery: true,
            // It finds its own files beside itself.
            exclude: ['@electric-sql/pglite', '@electric-sql/pglite-pgvector'],
            include: [
                'wasmoon',
                'sql.js',
                'typescript-browser',
                'react',
                'react-dom',
                'react-dom/client',
                'react/jsx-runtime',
                '@babel/parser',
                'sucrase',
                'vue',
                'vue/compiler-sfc',
                '@angular/compiler',
                '@angular/common',
                '@angular/common/http',
                '@angular/common/testing',
                '@angular/core',
                '@angular/core/rxjs-interop',
                '@angular/forms',
                '@angular/forms/signals',
                '@angular/platform-browser',
                '@angular/router',
                'rxjs',
            ],
        },
        // The Python worker is an ES module: Pyodide imports its own parts at run time.
        worker: {format: 'es', plugins: () => [typeScriptLib(), nodeKit(), cppKit(), unrealKit()]},
        server: {port: 5174, strictPort: true, cors: {origin: ['null', 'http://127.0.0.1:5173']}},
        preview: {port: 4174, strictPort: true, headers: {...headers, ...openAssets}},
        build: {
            sourcemap: false,
            target: 'esnext',
            rolldownOptions: {
                input: {
                    index: resolve(import.meta.dirname, 'index.html'),
                    live: resolve(import.meta.dirname, 'live/index.html'),
                },
            },
        },
    };
});
