import './globals.js';
import bufferModule, {Buffer} from 'buffer';
import path from 'path-browserify';
import {assert, strict} from './assert.js';
import {console, finishOutput, stderr, stdout} from './console.js';
import {crypto} from './crypto.js';
import {events} from './events.js';
import {files, promises} from './files.js';
import {fetch, Headers, http, Request, Response} from './http.js';
import {codeError, host} from './host.js';
import {finish, process} from './process.js';
import {sqlite} from './sqlite.js';
import {createInterface, Interface, stream} from './streams.js';
import {describe, reportTests, test} from './test.js';
import {AsyncResource, timers, timersPromises} from './timers.js';
import {util} from './util.js';
import {
    AbortController,
    AbortSignal,
    DOMException,
    Event,
    EventTarget,
    structuredClone,
    TextDecoder,
    TextEncoder,
    URL,
    URLSearchParams,
} from './web.js';
import {webcrypto} from './crypto.js';

Object.assign(process, {stdout, stderr});
Object.defineProperty(process, 'onExit', {value: finishOutput, enumerable: false});
const performance = {now: () => process.uptime() * 1000, timeOrigin: Date.now(), mark() {}, measure() {}};
const globals = {
    console,
    ...timers,
    AbortController,
    AbortSignal,
    Buffer,
    DOMException,
    Event,
    EventTarget,
    fetch,
    Headers,
    performance,
    process,
    Request,
    Response,
    structuredClone,
    TextDecoder,
    TextEncoder,
    URL,
    URLSearchParams,
    crypto: webcrypto,
    atob: text => Buffer.from(text, 'base64').toString('latin1'),
    btoa: text => Buffer.from(text, 'latin1').toString('base64'),
    queueMicrotask: globalThis.queueMicrotask,
};
for (const [name, value] of Object.entries(globals))
    Object.defineProperty(globalThis, name, {value, writable: true, configurable: true, enumerable: false});
globalThis.global = globalThis;
Object.defineProperty(Buffer.prototype, host.inspect, {
    value() {
        const bytes = [...this.subarray(0, 50)].map(byte => byte.toString(16).padStart(2, '0')).join(' ');
        return `<Buffer${bytes && ` ${bytes}`}${this.length > 50 ? ` ... ${this.length - 50} more byte${this.length > 51 ? 's' : ''}` : ''}>`;
    },
    enumerable: false,
});

const {posix = path} = path;
const absent = name => () => {
    throw codeError(
        Error,
        'ERR_FEATURE_UNAVAILABLE_ON_PLATFORM',
        `${name} нет в браузере: запусти этот код в своём Node.js.`,
    );
};
const quietChannel = () => ({hasSubscribers: false, publish() {}, subscribe() {}});
const isIP = text =>
    /^(?:\d{1,3}\.){3}\d{1,3}$/.test(text) && text.split('.').every(part => part < 256)
        ? 4
        : text.includes(':') && /^[\da-f:.]+$/i.test(text)
          ? 6
          : 0;
const url = {
    URL,
    URLSearchParams,
    fileURLToPath: value => decodeURIComponent(new URL(value).pathname),
    pathToFileURL: value => new URL('file://' + path.resolve(process.cwd(), value)),
    /** The old parser: packages ask it only for the path and the query. */
    parse(text) {
        const [, pathname, search = ''] = /^([^?#]*)(\?[^#]*)?/.exec(text) ?? [];
        return {
            pathname,
            search: search || null,
            query: search ? search.slice(1) : null,
            path: pathname + search,
            href: text,
        };
    },
    format: value => String(value.href ?? value),
};
const querystring = {
    parse(text) {
        const result = Object.create(null);
        for (const [name, value] of new URLSearchParams(text))
            result[name] = name in result ? [result[name], value].flat() : value;
        return result;
    },
    stringify: value =>
        String(
            new URLSearchParams(
                Object.entries(value).flatMap(([name, item]) => [item].flat().map(part => [name, part])),
            ),
        ),
    escape: encodeURIComponent,
    unescape: decodeURIComponent,
};

/** The modules by the names that a program imports them with. */
const modules = {
    assert,
    'assert/strict': strict,
    async_hooks: {AsyncResource},
    buffer: {...bufferModule, Buffer},
    crypto,
    diagnostics_channel: {
        channel: quietChannel,
        tracingChannel: () =>
            Object.fromEntries(['start', 'end', 'asyncStart', 'asyncEnd', 'error'].map(name => [name, quietChannel()])),
    },
    events,
    fs: files,
    'fs/promises': promises,
    http,
    https: {...http, createServer: absent('Модуля node:https')},
    net: {
        isIP,
        isIPv4: text => isIP(text) === 4,
        isIPv6: text => isIP(text) === 6,
        createServer: absent('Модуля node:net'),
        connect: absent('Модуля node:net'),
    },
    os: {
        EOL: '\n',
        platform: () => 'linux',
        type: () => 'Linux',
        cpus: () => Array.from({length: 4}, () => ({model: 'Browser', speed: 0})),
        availableParallelism: () => 4,
        hostname: () => 'horizon',
        homedir: () => '/home/user',
        tmpdir: () => '/tmp',
        totalmem: () => 8 * 1024 ** 3,
        freemem: () => 4 * 1024 ** 3,
        uptime: () => 3600,
    },
    path: Object.assign(path, {posix, win32: path}),
    'path/posix': posix,
    perf_hooks: {performance},
    process,
    querystring,
    readline: {createInterface, Interface},
    'readline/promises': {createInterface, Interface},
    sqlite,
    stream,
    'stream/promises': stream.promises,
    test: Object.assign(test, {describe}),
    timers,
    'timers/promises': timersPromises,
    tty: {isatty: () => false},
    url,
    util,
    zlib: {
        createGzip: absent('Сжатия node:zlib'),
        createGunzip: absent('Сжатия node:zlib'),
        createInflate: absent('Сжатия node:zlib'),
        createBrotliDecompress: absent('Сжатия node:zlib'),
    },
};
globalThis[Symbol.for('rdlearn.node')] = modules;

const isName = name =>
    /^[A-Za-z_$][\w$]*$/.test(name) &&
    !['default', 'constructor', 'arguments', 'length', 'name', 'prototype'].includes(name);
/** What the runner needs: the names to import and the last steps of a program. */
export default {
    names: JSON.stringify(
        Object.fromEntries(Object.entries(modules).map(([name, module]) => [name, Object.keys(module).filter(isName)])),
    ),
    finish() {
        reportTests();
        finish();
        finishOutput();
    },
    /** Returns whether the program has a listener for its own failures; without one the program ends. */
    handleError(error) {
        if (process.listenerCount('uncaughtException'))
            return process.emit('uncaughtException', error, 'uncaughtException');
        process.exitCode = 1;
        finish();
        finishOutput();
        return false;
    },
};
