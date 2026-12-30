// Builds the engine model for the compiler of cpp-kit and gives it to the runner and to the tests.
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {promisify} from 'node:util';
import {gunzip, gzip} from 'node:zlib';
import type {Plugin} from 'vite';
import {compileArguments} from '../cpp-kit/arguments.ts';
import {runTool} from '../cpp-kit/clang.ts';
import {packTree, unpackTree, type Tree} from '../cpp-kit/resources.ts';
import {openToolkit, toolkitVersion} from '../cpp-kit/toolkit.ts';
import {engineFile, engineHeader, engineMemory, engineObject} from './files.ts';
import {headerNames} from './header-names.ts';

const kit = import.meta.dirname;
const compress = promisify(gzip);
const decompress = promisify(gunzip);

/** The model's own files: headers and bodies. */
export async function readEngine(): Promise<Record<string, Uint8Array>> {
    const names = (await readdir(resolve(kit, 'engine'))).sort();
    return Object.fromEntries(
        await Promise.all(
            names.map(async name => [name, new Uint8Array(await readFile(resolve(kit, 'engine', name)))] as const),
        ),
    );
}

/** The version of the bodies in library/engine.o.gz. */
export async function engineVersion(): Promise<string> {
    const hash = createHash('sha256').update(await toolkitVersion());
    for (const [name, text] of Object.entries(await readEngine())) hash.update(name).update(text);
    return hash.digest('hex').slice(0, 12);
}

async function version(): Promise<string> {
    const hash = createHash('sha256').update(await engineVersion());
    for (const name of ['toolkit.ts', 'header-names.ts', 'files.ts']) hash.update(await readFile(resolve(kit, name)));
    return hash.digest('hex').slice(0, 12);
}

function addFile(tree: Tree, path: string, data: Uint8Array): void {
    const names = path.split('/');
    const file = names.pop() as string;
    let folder = tree;
    for (const name of names) folder = (folder[name] ??= {}) as Tree;
    folder[file] = data;
}

async function build(): Promise<Uint8Array> {
    const {clang, readyHeaders} = await openToolkit();
    const engine = await readEngine();
    const headers: Tree = Object.fromEntries(Object.entries(engine).filter(([name]) => name.endsWith('.h')));
    // Only the difference from the ready headers of C++ is kept, they are loaded anyway.
    const source = {unreal: headers, ...readyHeaders()};
    const args = [...compileArguments('cpp'), '-include-pch', 'ready.pch', '-emit-pch', '-fpch-instantiate-templates'];
    const {files, log} = await runTool(clang, [...args, '-x', 'c++-header', engineHeader, '-o', engineMemory], source);
    if (!files) throw new Error(`Clang could not build the engine model:\n${log}`);
    for (const name of headerNames) addFile(headers, name, new TextEncoder().encode('#pragma once\n'));
    const bodies = new Uint8Array(await decompress(await readFile(resolve(kit, 'library/engine.o.gz'))));
    return packTree({unreal: headers, [engineMemory]: files[engineMemory], [engineObject]: bodies});
}

let ready: Promise<{path: string; version: string}> | undefined;

/** Builds the file once for every version of this folder. */
export function prepareEngine(): Promise<{path: string; version: string}> {
    ready ??= (async () => {
        const name = await version();
        const directory = resolve(kit, '../../obj/unreal-kit', name);
        const path = resolve(directory, engineFile);
        if (!existsSync(path)) {
            await mkdir(dirname(directory), {recursive: true});
            const draft = await mkdtemp(`${directory}-`);
            await writeFile(resolve(draft, engineFile), await compress(await build(), {level: 9}));
            await rename(draft, directory).catch(() => rm(draft, {recursive: true}));
        }
        return {path, version: name};
    })();
    return ready;
}

/** The files for a program that runs in Node.js: the model and the ready headers of C++ that it stands on. */
export async function openEngine(): Promise<Tree> {
    const [{path}, {readyHeaders}] = await Promise.all([prepareEngine(), openToolkit()]);
    return {...unpackTree(new Uint8Array(await decompress(await readFile(path)))), ...readyHeaders()};
}

/** Serves the file from the runner's own origin. */
export function unrealKit(): Plugin {
    let isBuild = false;
    return {
        name: 'rdlearn-unreal-kit',
        configureServer(server) {
            server.middlewares.use('/unreal', (request, response, next) => {
                if (!request.url?.split('?')[0].endsWith(`/${engineFile}`)) return next();
                void prepareEngine()
                    .then(({path}) => readFile(path))
                    .then(file => response.setHeader('Content-Type', 'application/octet-stream').end(file), next);
            });
        },
        async config(_, {command}) {
            isBuild = command === 'build';
            return {define: {__UNREAL_URL__: JSON.stringify(`/unreal/${await version()}/${engineFile}`)}};
        },
        async generateBundle() {
            if (!isBuild) return;
            const {path, version: folder} = await prepareEngine();
            this.emitFile({type: 'asset', fileName: `unreal/${folder}/${engineFile}`, source: await readFile(path)});
        },
    };
}
