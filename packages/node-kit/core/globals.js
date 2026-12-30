/** What the packages of the kit look for while they start. */
import {Buffer} from 'buffer';
import {host} from './host.js';
import {AbortController, AbortSignal} from './web.js';

globalThis.AbortController = AbortController;
globalThis.AbortSignal = AbortSignal;
globalThis.global = globalThis;
// QuickJS writes the stack when it makes an error, and only V8 can write it again.
Error.captureStackTrace ??= () => {};
globalThis.process = {
    env: {},
    nextTick: (action, ...values) => host.nextTick(() => action(...values)),
    version: 'v26.15.1',
    versions: {node: '26.15.1'},
    cwd: () => '/home/user/app',
    platform: 'linux',
    stderr: {},
    emitWarning() {},
    on() {},
};

// The package is older than base64url.
const {toString} = Buffer.prototype;
Buffer.prototype.toString = function (encoding, start, end) {
    if (encoding !== 'base64url') return toString.call(this, encoding, start, end);
    return toString.call(this, 'base64', start, end).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
};
const {from} = Buffer;
Buffer.from = (value, encoding, length) => from(value, encoding === 'base64url' ? 'base64' : encoding, length);
const {isEncoding} = Buffer;
Buffer.isEncoding = name => name === 'base64url' || isEncoding(name);
