// The system calls that a program built for WASI makes: output, input, time, random numbers and a disk in memory.

const errors = {
    success: 0,
    access: 2,
    badFile: 8,
    exists: 20,
    invalid: 28,
    isDirectory: 31,
    notFound: 44,
    noSystem: 52,
    notDirectory: 54,
    notEmpty: 55,
    pipe: 70,
} as const;
const fileTypes = {terminal: 2, directory: 3, file: 4} as const;
const rootDescriptor = 3;

export class ProgramExit extends Error {
    readonly code: number;
    constructor(code: number) {
        super(`exit ${code}`);
        this.code = code;
    }
}

export interface Streams {
    stdin: string;
    /** Descriptor 1 is the output, 2 is for errors. */
    write: (text: string, isError: boolean) => void;
}

interface DiskFile {
    data: Uint8Array;
}
interface OpenFile {
    file: DiskFile;
    position: number;
    append: boolean;
}

export function createWasi({stdin, write}: Streams) {
    let memory: WebAssembly.Memory | undefined;
    const input = new TextEncoder().encode(stdin);
    let inputPosition = 0;
    const decoders = [new TextDecoder(), new TextDecoder()];
    const files = new Map<string, DiskFile>();
    const folders = new Set(['']);
    const open = new Map<number, OpenFile>();
    let nextDescriptor = rootDescriptor + 1;

    const view = () => new DataView((memory as WebAssembly.Memory).buffer);
    const bytes = (pointer: number, length: number) =>
        new Uint8Array((memory as WebAssembly.Memory).buffer, pointer, length);
    const readPath = (pointer: number, length: number) =>
        new TextDecoder()
            .decode(bytes(pointer, length))
            .split('/')
            .filter(name => name && name !== '.')
            .join('/');
    const parent = (path: string) => path.split('/').slice(0, -1).join('/');

    function* vectors(pointer: number, count: number) {
        for (let index = 0; index < count; index++) {
            const data = view();
            yield bytes(data.getUint32(pointer + index * 8, true), data.getUint32(pointer + index * 8 + 4, true));
        }
    }

    function writeStat(pointer: number, type: number, size: number) {
        const data = view();
        bytes(pointer, 64).fill(0);
        data.setUint8(pointer + 16, type);
        data.setBigUint64(pointer + 24, 1n, true);
        data.setBigUint64(pointer + 32, BigInt(size), true);
    }

    function writeFile(target: OpenFile, chunk: Uint8Array) {
        const {file} = target;
        if (target.append) target.position = file.data.length;
        const end = target.position + chunk.length;
        if (end > file.data.length) {
            const grown = new Uint8Array(end);
            grown.set(file.data);
            file.data = grown;
        }
        file.data.set(chunk, target.position);
        target.position = end;
    }

    const calls: Record<string, (...values: never[]) => number> = {
        args_get: () => errors.success,
        args_sizes_get: (count: number, size: number) => {
            view().setUint32(count, 0, true);
            view().setUint32(size, 0, true);
            return errors.success;
        },
        environ_get: () => errors.success,
        environ_sizes_get: (count: number, size: number) => {
            view().setUint32(count, 0, true);
            view().setUint32(size, 0, true);
            return errors.success;
        },
        clock_res_get: (_clock: number, pointer: number) => {
            view().setBigUint64(pointer, 1000n, true);
            return errors.success;
        },
        clock_time_get: (clock: number, _precision: bigint, pointer: number) => {
            const milliseconds = clock === 0 ? Date.now() : performance.now();
            view().setBigUint64(pointer, BigInt(Math.round(milliseconds * 1e6)), true);
            return errors.success;
        },
        random_get: (pointer: number, length: number) => {
            for (let done = 0; done < length; done += 65_536) {
                crypto.getRandomValues(bytes(pointer + done, Math.min(65_536, length - done)));
            }
            return errors.success;
        },
        sched_yield: () => errors.success,
        proc_exit: (code: number) => {
            throw new ProgramExit(code);
        },
        // Only sleeping waits here. A worker cannot give its thread away, so it waits in a loop.
        poll_oneoff: (subscriptions: number, events: number, count: number, ready: number) => {
            const data = view();
            const start = performance.now();
            let until = start;
            for (let index = 0; index < count; index++) {
                const pointer = subscriptions + index * 48;
                if (data.getUint8(pointer + 8) !== 0) continue;
                const time = Number(data.getBigUint64(pointer + 24, true)) / 1e6;
                const isAbsolute = data.getUint16(pointer + 40, true) & 1;
                const now = data.getUint32(pointer + 16, true) === 0 ? Date.now() : start;
                until = Math.max(until, start + (isAbsolute ? time - now : time));
                bytes(events + index * 32, 32).fill(0);
                data.setBigUint64(events + index * 32, data.getBigUint64(pointer, true), true);
            }
            while (performance.now() < until);
            data.setUint32(ready, count, true);
            return errors.success;
        },
        fd_write: (descriptor: number, pointer: number, count: number, written: number) => {
            const target = open.get(descriptor);
            if (!target && descriptor !== 1 && descriptor !== 2) return errors.badFile;
            let total = 0;
            for (const chunk of vectors(pointer, count)) {
                if (target) writeFile(target, chunk);
                else write(decoders[descriptor - 1].decode(chunk, {stream: true}), descriptor === 2);
                total += chunk.length;
            }
            view().setUint32(written, total, true);
            return errors.success;
        },
        fd_read: (descriptor: number, pointer: number, count: number, read: number) => {
            const target = open.get(descriptor);
            if (!target && descriptor !== 0) return errors.badFile;
            let total = 0;
            for (const place of vectors(pointer, count)) {
                const from = target ? target.position : inputPosition;
                const part = (target ? target.file.data : input).subarray(from, from + place.length);
                place.set(part);
                if (target) target.position += part.length;
                else inputPosition += part.length;
                total += part.length;
            }
            view().setUint32(read, total, true);
            return errors.success;
        },
        fd_seek: (descriptor: number, offset: bigint, whence: number, result: number) => {
            const target = open.get(descriptor);
            if (!target) return descriptor <= 2 ? errors.pipe : errors.badFile;
            const position = [0, target.position, target.file.data.length][whence] + Number(offset);
            if (position < 0) return errors.invalid;
            target.position = position;
            view().setBigUint64(result, BigInt(position), true);
            return errors.success;
        },
        fd_tell: (descriptor: number, result: number) => {
            const target = open.get(descriptor);
            if (!target) return errors.badFile;
            view().setBigUint64(result, BigInt(target.position), true);
            return errors.success;
        },
        fd_close: (descriptor: number) =>
            open.delete(descriptor) || descriptor <= rootDescriptor ? errors.success : errors.badFile,
        fd_sync: () => errors.success,
        fd_datasync: () => errors.success,
        fd_fdstat_set_flags: () => errors.success,
        fd_fdstat_get: (descriptor: number, pointer: number) => {
            if (descriptor > rootDescriptor && !open.has(descriptor)) return errors.badFile;
            const type =
                descriptor < rootDescriptor
                    ? fileTypes.terminal
                    : descriptor === rootDescriptor
                      ? fileTypes.directory
                      : fileTypes.file;
            bytes(pointer, 24).fill(0);
            view().setUint8(pointer, type);
            // A terminal cannot seek, and the library learns this from the rights.
            const rights = type === fileTypes.terminal ? 0x1fffffffn & ~0x24n : 0x1fffffffn;
            view().setBigUint64(pointer + 8, rights, true);
            view().setBigUint64(pointer + 16, 0x1fffffffn, true);
            return errors.success;
        },
        fd_filestat_get: (descriptor: number, pointer: number) => {
            const target = open.get(descriptor);
            if (!target && descriptor > rootDescriptor) return errors.badFile;
            const type = target
                ? fileTypes.file
                : descriptor === rootDescriptor
                  ? fileTypes.directory
                  : fileTypes.terminal;
            writeStat(pointer, type, target?.file.data.length ?? 0);
            return errors.success;
        },
        fd_prestat_get: (descriptor: number, pointer: number) => {
            if (descriptor !== rootDescriptor) return errors.badFile;
            view().setUint32(pointer, 0, true);
            view().setUint32(pointer + 4, 1, true);
            return errors.success;
        },
        fd_prestat_dir_name: (_descriptor: number, pointer: number, length: number) => {
            bytes(pointer, length).set(new TextEncoder().encode('/').subarray(0, length));
            return errors.success;
        },
        fd_readdir: (_descriptor: number, pointer: number, length: number, cookie: bigint, used: number) => {
            const names = [...files.keys(), ...folders].filter(name => name && !name.includes('/')).sort();
            let offset = 0;
            for (let index = Number(cookie); index < names.length && offset < length; index++) {
                const name = new TextEncoder().encode(names[index]);
                const entry = new Uint8Array(24 + name.length);
                const data = new DataView(entry.buffer);
                data.setBigUint64(0, BigInt(index + 1), true);
                data.setBigUint64(8, BigInt(index + 1), true);
                data.setUint32(16, name.length, true);
                data.setUint8(20, folders.has(names[index]) ? fileTypes.directory : fileTypes.file);
                entry.set(name, 24);
                const part = entry.subarray(0, length - offset);
                bytes(pointer + offset, part.length).set(part);
                offset += part.length;
            }
            view().setUint32(used, offset, true);
            return errors.success;
        },
        path_open: (
            _folder: number,
            _lookup: number,
            pathPointer: number,
            pathLength: number,
            create: number,
            rights: bigint,
            _inheriting: bigint,
            flags: number,
            result: number,
        ) => {
            const path = readPath(pathPointer, pathLength);
            if (folders.has(path)) {
                view().setUint32(result, rootDescriptor, true);
                return rights & 0x40n ? errors.isDirectory : errors.success;
            }
            const mustCreate = Boolean(create & 1);
            let file = files.get(path);
            if (create & 2) return file ? errors.notDirectory : errors.notFound;
            if (file && create & 4) return errors.exists;
            if (!file) {
                if (!mustCreate || !folders.has(parent(path))) return errors.notFound;
                file = {data: new Uint8Array()};
                files.set(path, file);
            } else if (create & 8) file.data = new Uint8Array();
            open.set(nextDescriptor, {file, position: 0, append: Boolean(flags & 1)});
            view().setUint32(result, nextDescriptor++, true);
            return errors.success;
        },
        path_filestat_get: (
            _folder: number,
            _lookup: number,
            pathPointer: number,
            pathLength: number,
            pointer: number,
        ) => {
            const path = readPath(pathPointer, pathLength);
            const file = files.get(path);
            if (!file && !folders.has(path)) return errors.notFound;
            writeStat(pointer, file ? fileTypes.file : fileTypes.directory, file?.data.length ?? 0);
            return errors.success;
        },
        path_unlink_file: (_folder: number, pathPointer: number, pathLength: number) =>
            files.delete(readPath(pathPointer, pathLength)) ? errors.success : errors.notFound,
        path_create_directory: (_folder: number, pathPointer: number, pathLength: number) => {
            const path = readPath(pathPointer, pathLength);
            if (files.has(path) || folders.has(path)) return errors.exists;
            if (!folders.has(parent(path))) return errors.notFound;
            folders.add(path);
            return errors.success;
        },
        path_remove_directory: (_folder: number, pathPointer: number, pathLength: number) => {
            const path = readPath(pathPointer, pathLength);
            if ([...files.keys(), ...folders].some(name => name.startsWith(`${path}/`))) return errors.notEmpty;
            return path && folders.delete(path) ? errors.success : errors.notFound;
        },
        path_rename: (
            _from: number,
            oldPointer: number,
            oldLength: number,
            _to: number,
            newPointer: number,
            newLength: number,
        ) => {
            const path = readPath(oldPointer, oldLength);
            const file = files.get(path);
            if (!file) return errors.notFound;
            files.delete(path);
            files.set(readPath(newPointer, newLength), file);
            return errors.success;
        },
    };

    return {
        /** Everything the module asks for; a call that is not here answers that the system has no such function. */
        imports(module: WebAssembly.Module): WebAssembly.Imports {
            const names = WebAssembly.Module.imports(module).map(({name}) => name);
            return {
                wasi_snapshot_preview1: Object.fromEntries(
                    names.map(name => [name, calls[name] ?? (() => errors.noSystem)]),
                ),
            };
        },
        /** Returns the code that the program ended with. */
        async start(instance: WebAssembly.Instance, main: () => Promise<void>): Promise<number> {
            memory = instance.exports.memory as WebAssembly.Memory;
            try {
                await main();
                return 0;
            } catch (error) {
                if (error instanceof ProgramExit) return error.code;
                throw error;
            }
        },
    };
}
