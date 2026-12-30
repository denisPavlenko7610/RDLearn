// Builds libcxx.a.gz: libc++, libc++abi and libunwind with exceptions. The package of the compiler has them without.
// Run it only for a new version of LLVM, with a folder that holds `libcxx`, `libcxxabi` and `libunwind`; the headers of
// `libc` that libc++ needs lie in `libcxx/libc`, as in the sources that Zig ships:
//     node packages/cpp-kit/library/build.mjs ../sources
import {readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {join, resolve} from 'node:path';
import {isMainThread, parentPort, Worker, workerData} from 'node:worker_threads';
import {gzipSync} from 'node:zlib';
import {runClang, runLLVM} from '@yowasp/clang';

const encode = text => new TextEncoder().encode(text);
const decode = bytes => new TextDecoder().decode(bytes);

function readTree(directory) {
    return Object.fromEntries(
        readdirSync(directory).map(name => {
            const path = join(directory, name);
            return [name, statSync(path).isDirectory() ? readTree(path) : new Uint8Array(readFileSync(path))];
        }),
    );
}

function readSources(root) {
    const part = path => readTree(join(root, path));
    const libcxx = {src: part('libcxx/src'), libc: part('libcxx/libc')};
    // The system has no call that copies a file inside the kernel.
    const {filesystem} = libcxx.src;
    filesystem['operations.cpp'] = encode(
        decode(filesystem['operations.cpp']).replace(
            '#  define _LIBCPP_FILESYSTEM_USE_COPY_FILE_RANGE',
            '#  define _LIBCPP_FILESYSTEM_USE_FSTREAM',
        ),
    );
    // The disk of the compiler does not follow `..` in the name of a header.
    for (const folder of Object.values(libcxx.libc.include)) {
        for (const name in folder)
            folder[name] = encode(decode(folder[name]).replaceAll('"../llvm-libc-', '"llvm-libc-'));
    }
    return {
        libcxx,
        libcxxabi: {src: part('libcxxabi/src'), include: part('libcxxabi/include')},
        libunwind: {src: part('libunwind/src'), include: part('libunwind/include')},
        // The tag that every thrown exception carries.
        'tag.s': encode('.tagtype __cpp_exception i32\n.globl __cpp_exception\n__cpp_exception:\n'),
    };
}

function listUnits(root) {
    const list = (folder, kind) =>
        readdirSync(join(root, folder))
            .filter(name => name.endsWith('.cpp') && !/noexception|thread_atexit/.test(name))
            .map(name => ({source: `${folder}/${name}`, kind}));
    return [
        ...['libcxx/src', 'libcxx/src/filesystem', 'libcxx/src/ryu']
            .flatMap(folder => list(folder, 'cxx'))
            .filter(({source}) => source !== 'libcxx/src/typeinfo.cpp'),
        ...list('libcxxabi/src', 'abi'),
        {source: 'libunwind/src/Unwind-wasm.c', kind: 'unwind'},
        {source: 'tag.s', kind: 'tag'},
    ];
}

const common = [
    '-c',
    '-Os',
    '-fwasm-exceptions',
    '-DNDEBUG',
    '-fvisibility=hidden',
    '-fvisibility-inlines-hidden',
    '-D_WASI_EMULATED_SIGNAL',
    '-D_WASI_EMULATED_PROCESS_CLOCKS',
    '-D_WASI_EMULATED_MMAN',
    '-DLIBCXX_BUILDING_LIBCXXABI',
    '-Wno-everything',
    '-Ilibcxxabi/include',
    '-Ilibunwind/include',
];
const own = {
    cxx: [
        '-D_LIBCPP_BUILDING_LIBRARY',
        '-D_LIBCPP_REMOVE_TRANSITIVE_INCLUDES',
        '-Ilibcxx/src',
        '-Ilibcxx/src/include',
        '-Ilibcxx/libc',
        '-Ilibcxx/libc/include',
    ],
    abi: ['-D_LIBCXXABI_BUILDING_LIBRARY', '-D_LIBCPP_BUILDING_LIBRARY', '-Ilibcxxabi/src', '-Ilibcxx/src'],
    unwind: ['-D_LIBUNWIND_IS_NATIVE_ONLY', '-D_LIBUNWIND_HIDE_SYMBOLS', '-Ilibunwind/src'],
    tag: [],
};

async function compile(sources, {source, kind}) {
    const isCpp = source.endsWith('.cpp');
    const language = isCpp ? ['-std=c++26', '-nostdinc++', '-isystem', '/usr/include/c++/v1'] : [];
    const args = [isCpp ? 'clang++' : 'clang', source, '-o', 'unit.o', ...common, ...language, ...own[kind]];
    let log = '';
    const stderr = bytes => {
        if (bytes) log += decode(bytes);
    };
    try {
        return (await runClang(args, sources, {stderr, fetchProgress() {}}))['unit.o'];
    } catch (error) {
        throw new Error(`${source}\n${log || error}`);
    }
}

const root = resolve(workerData ?? process.argv[2]);
if (isMainThread) {
    const units = listUnits(root);
    const objects = {};
    const next = worker => {
        const unit = units.pop();
        if (unit) worker.postMessage(unit);
        else void worker.terminate();
    };
    await Promise.all(
        Array.from({length: availableParallelism()}, () => {
            const worker = new Worker(new URL(import.meta.url), {workerData: root});
            worker.on('message', ({source, object}) => {
                objects[`${source.replaceAll('/', '_')}.o`] = object;
                next(worker);
            });
            next(worker);
            return new Promise((done, fail) => worker.on('exit', done).on('error', fail));
        }),
    );
    const names = Object.keys(objects).sort();
    const {['libcxx.a']: library} = await runLLVM(['ar', 'rcsD', 'libcxx.a', ...names], objects, {fetchProgress() {}});
    writeFileSync(join(import.meta.dirname, 'libcxx.a.gz'), gzipSync(library, {level: 9}));
} else {
    const sources = readSources(root);
    parentPort.on('message', async unit =>
        parentPort.postMessage({source: unit.source, object: await compile(sources, unit)}),
    );
}
