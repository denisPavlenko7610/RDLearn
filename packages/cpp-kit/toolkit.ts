import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {promisify} from 'node:util';
import {gunzip, gzip} from 'node:zlib';
import type {Plugin} from 'vite';
import {compileArguments, readyHeaders, uncheckedCode} from './arguments.ts';
import {runTool, type ClangModule, type Compiler} from './clang.ts';
import {compilerModule, toolkitFiles, type SystemFiles} from './files.ts';
import {packTree, unpackTree, type Tree} from './resources.ts';

const kit = import.meta.dirname;
const root = resolve(kit, '../..');
const compress = promisify(gzip);
const decompress = promisify(gunzip);

const moduleNames = ['llvm.core2.wasm', 'llvm.core3.wasm', 'llvm.core4.wasm'];

function packageDirectory(): string {
    const require = createRequire(resolve(root, 'apps/runner/package.json'));
    return dirname(require.resolve('@yowasp/clang'));
}

/** Files of an uncompressed tar archive. */
function readTar(archive: Uint8Array): Tree {
    const tree: Tree = {};
    const text = (start: number, length: number) =>
        new TextDecoder().decode(archive.subarray(start, start + length)).split('\0')[0];
    for (let offset = 0; offset + 512 <= archive.length && archive[offset];) {
        const size = Number.parseInt(text(offset + 124, 12), 8) || 0;
        const prefix = text(offset + 345, 155);
        const path = (prefix ? `${prefix}/` : '') + text(offset, 100);
        if (text(offset + 156, 1) !== '5') {
            const names = path.split('/');
            const file = names.pop() as string;
            let folder = tree;
            for (const name of names) folder = (folder[name] ??= {}) as Tree;
            folder[file] = archive.slice(offset + 512, offset + 512 + size);
        }
        offset += 512 + Math.ceil(size / 512) * 512;
    }
    return tree;
}

function replaceOnce(text: string, from: string | RegExp, to: string): string {
    const parts = text.split(from);
    if (parts.length !== 2) throw new Error(`Clang has changed: found ${parts.length - 1} of ${from}`);
    return parts.join(to);
}

/** The package downloads its files from its own address; the site keeps them packed in another place. */
export async function readClangModule(): Promise<string> {
    const source = await readFile(resolve(packageDirectory(), 'bundle.js'), 'utf8');
    const loader = /var modules = async \(fetch3\) => \(\{[\s\S]*?\n\}\);\nvar filesystem = async[\s\S]*?\n\}\);/;
    // What is left of loading by address is never called, but a bundler would look for the files.
    return replaceOnce(
        source,
        loader,
        'export const resources = {};\nvar modules = async () => resources.modules;\nvar filesystem = async () => ({usr: resources.usr});',
    )
        .replaceAll('import.meta.url', '"about:blank"')
        .replaceAll('import("node:fs/promises")', 'undefined');
}

/** Keeps what a program of a lesson can need: the compiler comes with headers of forty other processors. */
function trimSystem(usr: Tree): Tree {
    const include = usr.include as Tree;
    const libraries = {
        ...((usr.lib as Tree)['wasm32-wasip1'] as Tree),
        ...((usr.lib as Tree)['wasm32-unknown-wasip1'] as Tree),
    };
    const cpp = {...((include['c++'] as Tree).v1 as Tree)};
    delete cpp.__cxx03;
    const own = Object.entries(include).filter(([name]) =>
        /^(?:__?std|__float|std|float\.h|limits\.h|iso646\.h|inttypes\.h|tgmath\.h|varargs\.h|wasm32-wasip1$)/.test(
            name,
        ),
    );
    const needed = [
        'crt1-command.o',
        'libc.a',
        'libclang_rt.builtins.a',
        'libwasi-emulated-process-clocks.a',
        'libwasi-emulated-signal.a',
    ];
    return {
        include: {...Object.fromEntries(own), 'c++': {v1: cpp}},
        lib: Object.fromEntries(needed.map(name => [name, libraries[name]])),
    };
}

/** std::format is a template that every program would compile again; here it is a call of the ready library. */
function useReadyFormat(usr: Tree): void {
    const folder = (((usr.include as Tree)['c++'] as Tree).v1 as Tree).__format as Tree;
    const source = new TextDecoder().decode(folder['format_functions.h'] as Uint8Array);
    const before =
        '[[nodiscard]] _LIBCPP_ALWAYS_INLINE inline _LIBCPP_HIDE_FROM_ABI string vformat(string_view __fmt, format_args __args) {\n';
    const ready =
        `${before}#  ifndef _LIBCPP_BUILDING_LIBRARY\n` +
        `  extern string __rdlearn_vformat(string_view, format_args);\n` +
        `  return __rdlearn_vformat(__fmt, __args);\n#  endif\n`;
    folder['format_functions.h'] = new TextEncoder().encode(replaceOnce(source, before, ready));
}

export async function toolkitVersion(): Promise<string> {
    const hash = createHash('sha256');
    const {version: compiler} = JSON.parse(await readFile(resolve(packageDirectory(), '../package.json'), 'utf8'));
    hash.update(compiler);
    for (const folder of ['.', 'library', 'runtime']) {
        for (const name of (await readdir(resolve(kit, folder))).sort()) {
            if (/\.(?:ts|cpp|gz)$/.test(name)) hash.update(await readFile(resolve(kit, folder, name)));
        }
    }
    return hash.digest('hex').slice(0, 12);
}

export async function loadClang(directory: string): Promise<ClangModule> {
    const file = resolve(directory, 'clang.mjs');
    if (!existsSync(file)) await writeFile(file, await readClangModule());
    return (await import(pathToFileURL(file).href)) as ClangModule;
}

async function build(directory: string): Promise<void> {
    const source = packageDirectory();
    const compiler = await readFile(resolve(source, compilerModule));
    const small = await Promise.all(moduleNames.map(name => readFile(resolve(source, name))));
    const usr = trimSystem(readTar(await readFile(resolve(source, 'llvm-resources.tar'))));
    useReadyFormat(usr);
    usr['unchecked.txt'] = new TextEncoder().encode(uncheckedCode);
    const lib = usr.lib as Tree;
    lib['libcxx.a'] = new Uint8Array(await decompress(await readFile(resolve(kit, 'library/libcxx.a.gz'))));

    const clang = await loadClang(directory);
    const modules = await Promise.all([compiler, ...small].map(bytes => WebAssembly.compile(bytes)));
    clang.resources.modules = Object.fromEntries(
        [compilerModule, ...moduleNames].map((name, index) => [name, modules[index]]),
    );
    clang.resources.usr = usr;
    const compile = async (args: string[], files: Tree, output: string) => {
        const result = await runTool(clang, [...args, '-o', output], files);
        if (!result.files) throw new Error(`Clang could not build ${output}:\n${result.log}`);
        return result.files[output] as Uint8Array;
    };
    for (const name of ['program', 'threads', 'memory', 'undefined', 'format']) {
        const code = new Uint8Array(await readFile(resolve(kit, `runtime/${name}.cpp`)));
        const args = [...compileArguments('cpp', {checked: false}), '-Os', '-emit-obj', '-x', 'c++', `${name}.cpp`];
        lib[`${name}.o`] = await compile(args, {[`${name}.cpp`]: code}, `${name}.o`);
    }
    const list = new TextEncoder().encode(readyHeaders.map(name => `#include <${name}>\n`).join(''));
    const headers = await compile(
        [...compileArguments('cpp'), '-emit-pch', '-fpch-instantiate-templates', '-x', 'c++-header', 'ready.h'],
        {'ready.h': list},
        'ready.pch',
    );

    const system = packTree({
        usr,
        modules: Object.fromEntries(moduleNames.map((name, index) => [name, new Uint8Array(small[index])])),
    });
    await Promise.all(
        Object.entries({compiler, system, headers: packTree({'ready.h': list, 'ready.pch': headers})}).map(
            async ([name, bytes]) =>
                writeFile(
                    resolve(directory, toolkitFiles[name as keyof typeof toolkitFiles]),
                    await compress(bytes, {level: 9}),
                ),
        ),
    );
}

let ready: Promise<{directory: string; version: string}> | undefined;

/** Builds the files once for every version of this folder: it takes a minute. */
export function prepareToolkit(): Promise<{directory: string; version: string}> {
    ready ??= (async () => {
        const name = await toolkitVersion();
        const directory = resolve(root, 'obj/cpp-kit', name);
        if (!existsSync(directory)) {
            await mkdir(dirname(directory), {recursive: true});
            const draft = await mkdtemp(`${directory}-`);
            await build(draft);
            // Another process or thread could have finished first; its files are the same.
            await rename(draft, directory).catch(() => rm(draft, {recursive: true}));
        }
        return {directory, version: name};
    })();
    return ready;
}

/** The files for a program that runs in Node.js: the tests and the checks of the lessons. */
export async function openToolkit(): Promise<Compiler> {
    const {directory} = await prepareToolkit();
    const [compiler, system, headers] = await Promise.all(
        Object.values(toolkitFiles).map(
            async name => new Uint8Array(await decompress(await readFile(resolve(directory, name)))),
        ),
    );
    const clang = await loadClang(directory);
    const {usr, modules} = unpackTree(system) as SystemFiles;
    const names = [compilerModule, ...Object.keys(modules)];
    const compiled = await Promise.all([compiler, ...Object.values(modules)].map(bytes => WebAssembly.compile(bytes)));
    clang.resources.modules = Object.fromEntries(names.map((name, index) => [name, compiled[index]]));
    clang.resources.usr = usr;
    const ready = unpackTree(headers);
    return {clang, readyHeaders: () => ready};
}

/** Serves the files from the runner's own origin and gives the changed package as `virtual:clang`. */
export function cppKit(): Plugin {
    const id = 'virtual:clang';
    let isBuild = false;
    return {
        name: 'rdlearn-cpp-kit',
        resolveId: name => (name === id ? `\0${id}` : undefined),
        load: name => (name === `\0${id}` ? readClangModule() : undefined),
        configureServer(server) {
            server.middlewares.use('/cpp', (request, response, next) => {
                const name = request.url?.split('?')[0].split('/').at(-1) ?? '';
                if (!(Object.values(toolkitFiles) as string[]).includes(name)) return next();
                void prepareToolkit()
                    .then(({directory}) => readFile(resolve(directory, name)))
                    .then(file => response.setHeader('Content-Type', 'application/octet-stream').end(file), next);
            });
        },
        async config(_, {command}) {
            isBuild = command === 'build';
            return {define: {__CPP_URL__: JSON.stringify(`/cpp/${await toolkitVersion()}/`)}};
        },
        async generateBundle() {
            if (!isBuild) return;
            const {directory, version: folder} = await prepareToolkit();
            for (const name of Object.values(toolkitFiles)) {
                this.emitFile({
                    type: 'asset',
                    fileName: `cpp/${folder}/${name}`,
                    source: await readFile(resolve(directory, name)),
                });
            }
        },
    };
}
