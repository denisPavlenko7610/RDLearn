import {Buffer} from 'buffer';
import path from 'path-browserify';
import {codeError, host} from './host.js';
import {toBuffer, URL} from './web.js';

const root = '/home/user/app';
/** The disk of one run: folders are `null`. */
const disk = new Map([
    ['/', null],
    ['/home', null],
    ['/home/user', null],
    [root, null],
    ['/tmp', null],
]);
const times = new Map();

const reasons = {
    ENOENT: [-2, 'no such file or directory'],
    EEXIST: [-17, 'file already exists'],
    EISDIR: [-21, 'illegal operation on a directory'],
    ENOTDIR: [-20, 'not a directory'],
    ENOTEMPTY: [-39, 'directory not empty'],
};
function fail(code, syscall, name, target) {
    const [errno, reason] = reasons[code];
    const place = name === undefined ? '' : ` '${name}'${target === undefined ? '' : ` -> '${target}'`}`;
    throw codeError(Error, code, `${code}: ${reason}, ${syscall}${place}`, {
        errno,
        syscall,
        ...(name !== undefined && {path: name}),
        ...(target !== undefined && {dest: target}),
    });
}

function toName(value) {
    if (value instanceof URL) {
        if (value.protocol !== 'file:')
            throw codeError(TypeError, 'ERR_INVALID_URL_SCHEME', 'The URL must be of scheme file');
        return decodeURIComponent(value.pathname);
    }
    if (Buffer.isBuffer(value)) return value.toString();
    if (typeof value === 'string') return value;
    const got = value === undefined || value === null ? String(value) : `type ${typeof value} (${host.show(value)})`;
    throw codeError(
        TypeError,
        'ERR_INVALID_ARG_TYPE',
        `The "path" argument must be of type string or an instance of Buffer or URL. Received ${got}`,
    );
}
const find = name => path.resolve(root, name).replace(/(.)\/+$/, '$1');
const encodingOf = options => (typeof options === 'string' ? options : options?.encoding);
const children = folder => [...disk.keys()].filter(name => name !== '/' && path.dirname(name) === folder);

class Stats {
    constructor(place) {
        const content = disk.get(place);
        this.size = content ? content.length : 4096;
        this.mtime = times.get(place) ?? new Date();
        this.mtimeMs = this.mtime.getTime();
        this.ctime = this.birthtime = this.atime = this.mtime;
        this.mode = content ? 0o100644 : 0o40755;
        this.ino = [...disk.keys()].indexOf(place) + 1;
        Object.defineProperty(this, 'isFolder', {value: content === null, enumerable: false});
    }
    isFile() {
        return !this.isFolder;
    }
    isDirectory() {
        return this.isFolder;
    }
    isSymbolicLink() {
        return false;
    }
    isFIFO() {
        return false;
    }
}
class Dirent {
    constructor(place) {
        this.name = path.basename(place);
        this.parentPath = path.dirname(place);
        Object.defineProperty(this, 'isFolder', {value: disk.get(place) === null, enumerable: false});
    }
    isFile() {
        return !this.isFolder;
    }
    isDirectory() {
        return this.isFolder;
    }
}

function put(place, content) {
    disk.set(place, content);
    times.set(place, new Date());
}
function checkFolder(place, syscall, name) {
    const parent = disk.get(path.dirname(place));
    if (parent === undefined) fail('ENOENT', syscall, name);
    if (parent !== null) fail('ENOTDIR', syscall, name);
}
/** Checks a file before it is opened the way the flag asks. */
export function open(name, flag = 'r') {
    const text = toName(name);
    const place = find(text);
    const content = disk.get(place);
    if (content === null && flag !== 'r') fail('EISDIR', 'open', text);
    if (content === undefined && flag.startsWith('r')) fail('ENOENT', 'open', text);
    if (content !== undefined && flag.includes('x')) fail('EEXIST', 'open', text);
    if (content === undefined) checkFolder(place, 'open', text);
    if (flag.startsWith('w') || content === undefined) put(place, Buffer.alloc(0));
    return place;
}
export const getContent = place => disk.get(place);
export const append = (place, chunk) =>
    put(place, Buffer.concat([disk.get(place) ?? Buffer.alloc(0), toBuffer(chunk)]));

const operations = {
    readFile(name, options) {
        const content = disk.get(open(name));
        if (content === null) fail('EISDIR', 'read');
        const encoding = encodingOf(options);
        return encoding ? content.toString(encoding) : Buffer.from(content);
    },
    writeFile(name, content, options) {
        if (typeof content !== 'string' && !ArrayBuffer.isView(content)) {
            const got =
                content === undefined || content === null
                    ? String(content)
                    : typeof content === 'object'
                      ? `an instance of ${content.constructor?.name}`
                      : `type ${typeof content} (${host.show(content)})`;
            throw codeError(
                TypeError,
                'ERR_INVALID_ARG_TYPE',
                `The "data" argument must be of type string or an instance of Buffer, TypedArray, or DataView. Received ${got}`,
            );
        }
        const flag = options?.flag ?? 'w';
        append(open(name, flag), content);
    },
    appendFile(name, content) {
        append(open(name, 'a'), content);
    },
    mkdir(name, options) {
        const text = toName(name);
        const place = find(text);
        if (disk.has(place)) {
            if (options?.recursive && disk.get(place) === null) return undefined;
            fail('EEXIST', 'mkdir', text);
        }
        if (!options?.recursive) {
            checkFolder(place, 'mkdir', text);
            put(place, null);
            return undefined;
        }
        let first;
        const steps = place
            .split('/')
            .slice(1)
            .map((_, index, all) => '/' + all.slice(0, index + 1).join('/'));
        for (const step of steps) {
            if (disk.get(step)) fail('ENOTDIR', 'mkdir', text);
            if (disk.has(step)) continue;
            put(step, null);
            first ??= step;
        }
        return first;
    },
    mkdtemp(prefix) {
        const place = find(toName(prefix)) + host.hex(3);
        put(place, null);
        return place;
    },
    readdir(name, options) {
        const text = toName(name);
        const place = find(text);
        if (!disk.has(place)) fail('ENOENT', 'scandir', text);
        if (disk.get(place) !== null) fail('ENOTDIR', 'scandir', text);
        const list = folder => {
            const items = children(folder).sort();
            return options?.recursive
                ? [...items, ...items.filter(item => disk.get(item) === null).flatMap(list)]
                : items;
        };
        return list(place).map(item => (options?.withFileTypes ? new Dirent(item) : path.relative(place, item)));
    },
    stat(name, options) {
        const text = toName(name);
        const place = find(text);
        if (!disk.has(place)) {
            if (options?.throwIfNoEntry === false) return undefined;
            fail('ENOENT', 'stat', text);
        }
        return new Stats(place);
    },
    access(name) {
        const text = toName(name);
        if (!disk.has(find(text))) fail('ENOENT', 'access', text);
    },
    unlink(name) {
        const text = toName(name);
        const place = find(text);
        if (!disk.has(place)) fail('ENOENT', 'unlink', text);
        if (disk.get(place) === null) fail('EISDIR', 'unlink', text);
        disk.delete(place);
    },
    rmdir(name) {
        const text = toName(name);
        const place = find(text);
        if (!disk.has(place)) fail('ENOENT', 'rmdir', text);
        if (disk.get(place) !== null) fail('ENOTDIR', 'rmdir', text);
        if (children(place).length) fail('ENOTEMPTY', 'rmdir', text);
        disk.delete(place);
    },
    rm(name, options) {
        const text = toName(name);
        const place = find(text);
        if (!disk.has(place)) {
            if (options?.force) return;
            fail('ENOENT', 'lstat', text);
        }
        if (disk.get(place) === null && !options?.recursive) {
            throw codeError(
                Error,
                'ERR_FS_EISDIR',
                `Path is a directory: rm returned EISDIR (is a directory) ${text}`,
                {syscall: 'rm', path: text, errno: 21},
            );
        }
        for (const item of Array.from(disk.keys())) if (item === place || item.startsWith(place + '/')) disk.delete(item);
    },
    rename(name, target) {
        const [text, targetText] = [toName(name), toName(target)];
        const [place, targetPlace] = [find(text), find(targetText)];
        if (!disk.has(place) || !disk.has(path.dirname(targetPlace))) fail('ENOENT', 'rename', text, targetText);
        for (const item of Array.from(disk.keys())) {
            if (item !== place && !item.startsWith(place + '/')) continue;
            put(targetPlace + item.slice(place.length), disk.get(item));
            disk.delete(item);
        }
    },
    copyFile(name, target) {
        const [text, targetText] = [toName(name), toName(target)];
        const content = disk.get(find(text));
        if (content === undefined || !disk.has(path.dirname(find(targetText))))
            fail('ENOENT', 'copyfile', text, targetText);
        put(find(targetText), Buffer.from(content));
    },
    realpath(name) {
        const text = toName(name);
        if (!disk.has(find(text))) fail('ENOENT', 'lstat', text);
        return find(text);
    },
    truncate(name, length = 0) {
        const place = open(name, 'r+');
        put(place, disk.get(place).subarray(0, length));
    },
};
operations.lstat = operations.stat;

const constants = {F_OK: 0, R_OK: 4, W_OK: 2, X_OK: 1};
export const files = {
    constants,
    Stats,
    Dirent,
    existsSync: name => (typeof name === 'string' || name instanceof URL) && disk.has(find(toName(name))),
};
export const promises = {constants};
for (const [name, operation] of Object.entries(operations)) {
    files[name + 'Sync'] = operation;
    // The disk answers after the current code, so the call never blocks.
    promises[name] = async (...values) => {
        await new Promise(resolve => host.poll(resolve));
        return operation(...values);
    };
    files[name] = (...values) => {
        const done = values.pop();
        if (typeof done !== 'function') {
            throw codeError(
                TypeError,
                'ERR_INVALID_ARG_TYPE',
                `The "cb" argument must be of type function. Received ${host.show(done)}`,
            );
        }
        host.poll(() => {
            let result;
            try {
                result = operation(...values);
            } catch (error) {
                return done(error);
            }
            if (result === undefined) done(null);
            else done(null, result);
        });
    };
}
files.promises = promises;
