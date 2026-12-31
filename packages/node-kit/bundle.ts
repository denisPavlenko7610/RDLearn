import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {build, normalizePath, type Plugin} from 'vite';

/** The packages of npm that a program can import; the kit itself is `core`. */
export const nodePackages = ['express'] as const;

const require = createRequire(resolve(import.meta.dirname, '../../apps/runner/package.json'));
const builtins = [
    'assert',
    'async_hooks',
    'buffer',
    'crypto',
    'diagnostics_channel',
    'events',
    'fs',
    'http',
    'https',
    'net',
    'os',
    'path',
    'querystring',
    'stream',
    'timers',
    'tty',
    'url',
    'util',
    'zlib',
];

/** The packages take Node's modules from the kit, and the kit takes its own packages from npm. */
function nodeModules(isCore: boolean): Plugin {
    return {
        name: 'rdlearn-node-modules',
        enforce: 'pre',
        resolveId(name) {
            const module = name.replace(/^node:/, '').replace(/\/$/, '');
            if (isCore) {
                if (module === 'buffer') return require.resolve('buffer/');
                if (module === 'path-browserify') return require.resolve('path-browserify');
                // Use the same ID as relative imports inside readable-stream on Windows.
                if (module.startsWith('readable-stream')) return normalizePath(require.resolve(module));
                if (module === 'process' || name === '../shims/process') return '\0core:process';
                return ['events', 'abort-controller'].includes(module) ? `\0core:${module}` : null;
            }
            if (module === 'iconv-lite') return `\0iconv`;
            if (module === 'debug' || module === 'depd') return `\0${module}`;
            if (builtins.includes(module)) return `\0node:${module}`;
            return name.startsWith('.') || name.startsWith('\0') ? null : require.resolve(name);
        },
        load(id) {
            if (id === '\0core:events')
                return `export {EventEmitter, once, on, EventEmitter as default} from ${JSON.stringify(resolve(import.meta.dirname, 'core/events.js'))};`;
            if (id === '\0core:abort-controller') return 'export const {AbortController, AbortSignal} = globalThis;';
            // The packages take `process` once, before the kit has built it.
            if (id === '\0core:process')
                return 'module.exports = new Proxy({}, {get: (target, name) => globalThis.process[name]});';
            // Bodies come in UTF-8, and the tables of the other encodings weigh more than the package.
            if (id === '\0iconv')
                return `
                module.exports = {
                    encodingExists: name => /^utf-?8$/i.test(name),
                    getDecoder: () => {
                        const decoder = new TextDecoder();
                        return {write: chunk => decoder.decode(chunk, {stream: true}), end: () => decoder.decode()};
                    },
                    decode: chunk => Buffer.from(chunk).toString('utf8'),
                    encode: text => Buffer.from(text, 'utf8'),
                };`;
            if (id === '\0debug') return 'module.exports = () => Object.assign(() => {}, {enabled: false});';
            // It reads the stack of V8 to tell where an old call comes from.
            if (id === '\0depd')
                return 'module.exports = () => Object.assign(() => {}, {function: action => action, property() {}});';
            if (id.startsWith('\0node:'))
                return `module.exports = globalThis[Symbol.for('rdlearn.node')][${JSON.stringify(id.slice(6))}];`;
            return null;
        },
    };
}

/** One script of a package with everything that it needs, for an engine that has no Node.js. */
export async function bundleNodeModule(name: 'core' | (typeof nodePackages)[number]): Promise<string> {
    const isCore = name === 'core';
    const result = await build({
        configFile: false,
        logLevel: 'error',
        mode: 'production',
        plugins: [nodeModules(isCore)],
        define: {'process.env.NODE_ENV': '"production"', 'process.env.READABLE_STREAM': 'undefined'},
        build: {
            write: false,
            target: 'es2023',
            // Names stay: a program can see them in an error or in `constructor.name`.
            rolldownOptions: {output: {minify: {compress: true, mangle: false, codegen: {removeWhitespace: true}}}},
            lib: {
                entry: isCore ? resolve(import.meta.dirname, 'core/index.js') : require.resolve(name),
                formats: ['es'],
                fileName: 'bundle',
            },
        },
    });
    const [output] = Array.isArray(result) ? result : [result];
    if (!('output' in output)) throw new Error(`${name} was not bundled`);
    return output.output[0].code;
}

/** Gives the kit to the worker as texts, each in a file of its own: only a program of Node.js downloads them. */
export function nodeKit(): Plugin {
    const prefix = 'virtual:node-kit';
    const texts = new Map<string, Promise<string>>();
    return {
        name: 'rdlearn-node-kit',
        resolveId: name => (name.startsWith(prefix) ? `\0${name}` : undefined),
        async load(id) {
            if (!id.startsWith(`\0${prefix}`)) return undefined;
            const names = ['core', ...nodePackages] as const;
            const name = names.find(item => id.endsWith(`/${item}`));
            if (!name)
                return `export default {${names.map(item => `${item}: () => import('${prefix}/${item}')`).join(', ')}};`;
            if (!texts.has(name)) texts.set(name, bundleNodeModule(name));
            return `export default ${JSON.stringify(await texts.get(name))};`;
        },
    };
}
