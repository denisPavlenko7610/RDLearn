import {Buffer} from 'buffer';
import {EventEmitter} from './events.js';
import {codeError, host} from './host.js';
import {stream} from './streams.js';
import {toBuffer, URL, URLSearchParams} from './web.js';

const {Readable, Writable} = stream;
/** Ports that a program of this run listens to. */
const servers = new Map();

export const STATUS_CODES = {
    100: 'Continue',
    101: 'Switching Protocols',
    103: 'Early Hints',
    200: 'OK',
    201: 'Created',
    202: 'Accepted',
    204: 'No Content',
    205: 'Reset Content',
    206: 'Partial Content',
    301: 'Moved Permanently',
    302: 'Found',
    303: 'See Other',
    304: 'Not Modified',
    307: 'Temporary Redirect',
    308: 'Permanent Redirect',
    400: 'Bad Request',
    401: 'Unauthorized',
    402: 'Payment Required',
    403: 'Forbidden',
    404: 'Not Found',
    405: 'Method Not Allowed',
    406: 'Not Acceptable',
    408: 'Request Timeout',
    409: 'Conflict',
    410: 'Gone',
    411: 'Length Required',
    412: 'Precondition Failed',
    413: 'Payload Too Large',
    414: 'URI Too Long',
    415: 'Unsupported Media Type',
    416: 'Range Not Satisfiable',
    418: "I'm a Teapot",
    422: 'Unprocessable Entity',
    425: 'Too Early',
    426: 'Upgrade Required',
    428: 'Precondition Required',
    429: 'Too Many Requests',
    431: 'Request Header Fields Too Large',
    500: 'Internal Server Error',
    501: 'Not Implemented',
    502: 'Bad Gateway',
    503: 'Service Unavailable',
    504: 'Gateway Timeout',
    505: 'HTTP Version Not Supported',
};
export const METHODS = ['DELETE', 'GET', 'HEAD', 'OPTIONS', 'PATCH', 'POST', 'PUT', 'QUERY'];

export class Headers {
    #items = new Map();
    constructor(init) {
        if (!init) return;
        const pairs = typeof init[Symbol.iterator] === 'function' ? init : Object.entries(init);
        for (const [name, value] of pairs) this.append(name, value);
    }
    append(name, value) {
        const key = String(name).toLowerCase();
        this.#items.set(key, [...(this.#items.get(key) ?? []), String(value).trim()]);
    }
    set(name, value) {
        this.#items.set(String(name).toLowerCase(), [String(value).trim()]);
    }
    get(name) {
        const values = this.#items.get(String(name).toLowerCase());
        return values ? values.join(name.toLowerCase() === 'cookie' ? '; ' : ', ') : null;
    }
    has(name) {
        return this.#items.has(String(name).toLowerCase());
    }
    delete(name) {
        this.#items.delete(String(name).toLowerCase());
    }
    getSetCookie() {
        return [...(this.#items.get('set-cookie') ?? [])];
    }
    forEach(action) {
        for (const [name, value] of this) action(value, name, this);
    }
    *entries() {
        for (const name of [...this.#items.keys()].sort()) {
            if (name === 'set-cookie') for (const value of this.#items.get(name)) yield [name, value];
            else yield [name, this.get(name)];
        }
    }
    *keys() {
        for (const [name] of this) yield name;
    }
    *values() {
        for (const [, value] of this) yield value;
    }
    [Symbol.iterator]() {
        return this.entries();
    }
    [host.inspect]() {
        return 'Headers ' + host.show(Object.fromEntries(this), 1);
    }
}

/** A body that arrives in pieces: the receiver waits for each. */
class Body {
    #chunks = [];
    #waiting = [];
    #end = false;
    #failure;
    locked = false;
    push(chunk) {
        if (this.#waiting.length) this.#waiting.shift().resolve({value: chunk, done: false});
        else this.#chunks.push(chunk);
    }
    end() {
        this.#end = true;
        for (const {resolve} of this.#waiting.splice(0)) resolve({value: undefined, done: true});
    }
    fail(error) {
        this.#failure ??= error;
        for (const {reject} of this.#waiting.splice(0)) reject(error);
    }
    read() {
        if (this.#chunks.length) return Promise.resolve({value: this.#chunks.shift(), done: false});
        if (this.#failure) return Promise.reject(this.#failure);
        if (this.#end) return Promise.resolve({value: undefined, done: true});
        return new Promise((resolve, reject) => this.#waiting.push({resolve, reject}));
    }
    cancel() {
        this.onCancel?.();
        this.end();
        return Promise.resolve();
    }
    getReader() {
        this.locked = true;
        return {read: () => this.read(), cancel: () => this.cancel(), releaseLock: () => (this.locked = false)};
    }
    pipeThrough(transform) {
        const result = new Body();
        (async () => {
            for await (const chunk of this)
                result.push(transform.decode ? transform.decode(chunk, {stream: true}) : chunk);
            result.end();
        })();
        return result;
    }
    [Symbol.asyncIterator]() {
        this.locked = true;
        return {next: () => this.read(), return: async () => (await this.cancel(), {value: undefined, done: true})};
    }
}

function toBody(value, headers) {
    if (value === undefined || value === null) return null;
    const body = new Body();
    if (typeof value[Symbol.asyncIterator] === 'function') {
        (async () => {
            for await (const chunk of value) body.push(toBuffer(chunk));
            body.end();
        })().catch(error => body.fail(error));
        return body;
    }
    if (!headers.has('content-type')) {
        if (value instanceof URLSearchParams)
            headers.set('content-type', 'application/x-www-form-urlencoded;charset=UTF-8');
        else if (typeof value === 'string') headers.set('content-type', 'text/plain;charset=UTF-8');
    }
    const bytes = toBuffer(value);
    body.size = bytes.length;
    if (bytes.length) body.push(new Uint8Array(bytes));
    body.end();
    return body;
}

class Message {
    bodyUsed = false;
    #body;
    setBody(body) {
        this.#body = body;
    }
    get body() {
        return this.#body;
    }
    async #read() {
        if (this.bodyUsed || this.#body?.locked) throw new TypeError('Body is unusable: Body has already been read');
        this.bodyUsed = true;
        const chunks = [];
        if (this.#body) for await (const chunk of this.#body) chunks.push(toBuffer(chunk));
        return Buffer.concat(chunks);
    }
    async text() {
        return (await this.#read()).toString('utf8');
    }
    async json() {
        return JSON.parse(await this.text());
    }
    async bytes() {
        return new Uint8Array(await this.#read());
    }
    async arrayBuffer() {
        return (await this.bytes()).buffer;
    }
}

export class Request extends Message {
    constructor(input, init = {}) {
        super();
        const from = input instanceof Request ? input : undefined;
        this.url = from ? from.url : new URL(String(input)).href;
        this.method = String(init.method ?? from?.method ?? 'GET').toUpperCase();
        this.headers = new Headers(init.headers ?? from?.headers);
        this.signal = init.signal ?? from?.signal;
        this.redirect = init.redirect ?? from?.redirect ?? 'follow';
        const hasBody = init.body !== undefined && init.body !== null;
        if (hasBody && ['GET', 'HEAD'].includes(this.method))
            throw new TypeError('Request with GET/HEAD method cannot have body.');
        this.setBody(hasBody ? toBody(init.body, this.headers) : (from?.body ?? null));
    }
}

export class Response extends Message {
    constructor(body, {status = 200, statusText = '', headers} = {}) {
        super();
        this.status = status;
        this.statusText = statusText;
        this.headers = new Headers(headers);
        this.ok = status >= 200 && status < 300;
        this.redirected = false;
        this.type = 'default';
        this.url = '';
        this.setBody(body instanceof Body ? body : toBody(body, this.headers));
    }
    static json(value, init = {}) {
        const headers = new Headers(init.headers);
        if (!headers.has('content-type')) headers.set('content-type', 'application/json');
        return new Response(JSON.stringify(value), {...init, headers});
    }
}

class Socket extends EventEmitter {
    remoteAddress = '127.0.0.1';
    remoteFamily = 'IPv4';
    remotePort = 50000;
    localPort = 0;
    encrypted = false;
    readable = true;
    writable = true;
    destroyed = false;
    setTimeout() {
        return this;
    }
    setKeepAlive() {
        return this;
    }
    setNoDelay() {
        return this;
    }
    address() {
        return {address: '127.0.0.1', family: 'IPv4', port: this.localPort};
    }
    destroy(error) {
        if (this.destroyed) return this;
        this.destroyed = true;
        this.writable = false;
        if (error) this.emit('error', error);
        this.emit('close');
        return this;
    }
}

const single = new Set([
    'age',
    'authorization',
    'content-length',
    'content-type',
    'etag',
    'expires',
    'from',
    'host',
    'if-modified-since',
    'last-modified',
    'location',
    'referer',
    'user-agent',
]);
export class IncomingMessage extends Readable {
    constructor(socket) {
        super({autoDestroy: true});
        this.socket = this.connection = socket;
        this.httpVersion = '1.1';
        this.httpVersionMajor = 1;
        this.httpVersionMinor = 1;
        this.complete = false;
        this.headers = {};
        this.rawHeaders = [];
        this.url = '';
        this.method = null;
        this.aborted = false;
    }
    addHeaders(headers) {
        for (const [name, value] of headers) {
            this.rawHeaders.push(name, value);
            if (name === 'set-cookie') (this.headers[name] ??= []).push(value);
            else if (this.headers[name] === undefined) this.headers[name] = value;
            else if (!single.has(name)) this.headers[name] += (name === 'cookie' ? '; ' : ', ') + value;
        }
    }
    _read() {
        this.start?.();
    }
    setTimeout() {
        return this;
    }
}

const sent = action =>
    codeError(Error, 'ERR_HTTP_HEADERS_SENT', `Cannot ${action} headers after they are sent to the client`);
export class OutgoingMessage extends Writable {
    constructor() {
        super({highWaterMark: 64 * 1024});
        this.fields = new Map();
        this.headersSent = false;
        this.sendDate = true;
        this.finished = false;
    }
    setHeader(name, value) {
        if (this.headersSent) throw sent('set');
        if (value === undefined)
            throw codeError(
                TypeError,
                'ERR_HTTP_INVALID_HEADER_VALUE',
                `Invalid value "undefined" for header "${name}"`,
            );
        const text = Array.isArray(value) ? value.join('') : String(value);
        if (/[^\t\x20-\x7e\x80-\xff]/.test(text))
            throw codeError(TypeError, 'ERR_INVALID_CHAR', `Invalid character in header content ["${name}"]`);
        this.fields.set(name.toLowerCase(), [name, value]);
        return this;
    }
    appendHeader(name, value) {
        const before = this.getHeader(name);
        return this.setHeader(name, before === undefined ? value : [before, value].flat());
    }
    getHeader(name) {
        return this.fields.get(name.toLowerCase())?.[1];
    }
    hasHeader(name) {
        return this.fields.has(name.toLowerCase());
    }
    removeHeader(name) {
        if (this.headersSent) throw sent('remove');
        this.fields.delete(name.toLowerCase());
    }
    getHeaders() {
        return Object.assign(
            Object.create(null),
            Object.fromEntries([...this.fields].map(([key, [, value]]) => [key, value])),
        );
    }
    getHeaderNames() {
        return [...this.fields.keys()];
    }
    getRawHeaderNames() {
        return [...this.fields.values()].map(([name]) => name);
    }
}

export class ServerResponse extends OutgoingMessage {
    constructor(req, deliver) {
        super();
        this.req = req;
        this.socket = this.connection = req?.socket ?? null;
        this.statusCode = 200;
        this.statusMessage = undefined;
        this.shouldKeepAlive = true;
        this.deliver = deliver;
    }
    writeHead(status, reason, headers) {
        if (this.headersSent)
            throw codeError(Error, 'ERR_HTTP_HEADERS_SENT', 'Cannot write headers after they are sent to the client');
        const more = typeof reason === 'string' ? headers : reason;
        if (!Number.isInteger(status) || status < 100 || status > 999)
            throw codeError(RangeError, 'ERR_HTTP_INVALID_STATUS_CODE', `Invalid status code: ${status}`);
        this.statusCode = status;
        if (typeof reason === 'string') this.statusMessage = reason;
        for (const [name, value] of Object.entries(more ?? {})) this.setHeader(name, value);
        // Written headers are fixed, though they leave with the first piece of the body.
        this.isHeadWritten = true;
        this.headersSent = true;
        return this;
    }
    sendHead(size) {
        if (this.isHeadSent) return;
        const status = this.statusCode;
        if (!Number.isInteger(status) || status < 100 || status > 999)
            throw codeError(RangeError, 'ERR_HTTP_INVALID_STATUS_CODE', `Invalid status code: ${host.show(status)}`);
        this.isHeadSent = true;
        this.hasBody = this.req?.method !== 'HEAD' && ![204, 304].includes(status) && status >= 200;
        const headers = new Headers();
        for (const [name, value] of this.fields.values()) for (const item of [value].flat()) headers.append(name, item);
        if (!headers.has('date') && this.sendDate) headers.set('date', new Date().toUTCString());
        if (!headers.has('connection') && this.req?.headers.connection === 'close') headers.set('connection', 'close');
        if (!headers.has('connection')) {
            headers.set('connection', 'keep-alive');
            headers.set('keep-alive', 'timeout=5');
        }
        if (this.hasBody && !headers.has('content-length') && !headers.has('transfer-encoding')) {
            if (size === undefined) headers.set('transfer-encoding', 'chunked');
            else headers.set('content-length', size);
        }
        this.headersSent = true;
        this.statusMessage ??= STATUS_CODES[status] ?? 'unknown';
        this.body = new Body();
        this.body.onCancel = () => {
            if (!this.writableEnded) host.poll(() => this.socket?.destroy());
        };
        this.deliver?.(
            new Response(this.hasBody ? this.body : null, {status, statusText: this.statusMessage, headers}),
        );
    }
    flushHeaders() {
        this.sendHead();
    }
    write(chunk, encoding, done) {
        if (!this.writableEnded) this.sendHead();
        return super.write(chunk, encoding, done);
    }
    end(chunk, encoding, done) {
        if (typeof chunk === 'function') [chunk, encoding, done] = [undefined, undefined, chunk];
        if (typeof encoding === 'function') [encoding, done] = [undefined, encoding];
        if (chunk !== undefined && chunk !== null && typeof chunk !== 'string' && !ArrayBuffer.isView(chunk)) {
            const got =
                typeof chunk === 'object'
                    ? `an instance of ${chunk.constructor?.name}`
                    : `type ${typeof chunk} (${host.show(chunk)})`;
            throw codeError(
                TypeError,
                'ERR_INVALID_ARG_TYPE',
                `The "chunk" argument must be of type string or an instance of Buffer or Uint8Array. Received ${got}`,
            );
        }
        if (!this.writableEnded) this.sendHead(chunk ? toBuffer(chunk).length : 0);
        this.finished = true;
        return super.end(chunk, encoding, done);
    }
    _write(chunk, encoding, done) {
        host.poll(() => {
            if (this.hasBody) this.body.push(new Uint8Array(chunk));
            done();
        });
    }
    _final(done) {
        this.body.end();
        done();
    }
    _destroy(error, done) {
        if (error) this.socket?.destroy();
        done(error);
    }
    setTimeout() {
        return this;
    }
    writeContinue() {}
}

export class Server extends EventEmitter {
    listening = false;
    timeout = 0;
    keepAliveTimeout = 5000;
    requestTimeout = 300000;
    headersTimeout = 60000;
    #active = 0;
    #closing = false;
    constructor(options, handler) {
        super();
        const listener = typeof options === 'function' ? options : handler;
        if (listener) this.on('request', listener);
    }
    listen(...values) {
        const done = typeof values.at(-1) === 'function' ? values.pop() : undefined;
        const [first, name] = values;
        const wanted = Number((typeof first === 'object' ? first?.port : first) ?? 0);
        if (done) this.once('listening', done);
        if (!(wanted >= 0 && wanted < 65536))
            throw codeError(
                RangeError,
                'ERR_SOCKET_BAD_PORT',
                `options.port should be >= 0 and < 65536. Received ${host.show(first)}.`,
            );
        let port = wanted;
        while (!port || (!wanted && servers.has(port))) port = 40000 + Math.floor(Math.random() * 20000);
        const isBusy = servers.has(port);
        if (!isBusy) {
            servers.set(port, this);
            this.listening = true;
            this.port = port;
            this.host = typeof name === 'string' ? name : '::';
        }
        host.poll(() => {
            if (!isBusy) return this.emit('listening');
            this.emit(
                'error',
                codeError(Error, 'EADDRINUSE', `listen EADDRINUSE: address already in use :::${port}`, {
                    errno: -98,
                    syscall: 'listen',
                    address: '::',
                    port,
                }),
            );
        });
        return this;
    }
    address() {
        return this.listening
            ? {address: this.host, family: this.host.includes(':') ? 'IPv6' : 'IPv4', port: this.port}
            : null;
    }
    /** New requests are refused at once, and those that have started are finished. */
    close(done) {
        if (!this.listening) {
            const error = codeError(Error, 'ERR_SERVER_NOT_RUNNING', 'Server is not running.');
            if (done) host.poll(() => done(error));
            return this;
        }
        if (done) this.once('close', done);
        servers.delete(this.port);
        this.listening = false;
        this.#closing = true;
        this.#check();
        return this;
    }
    #check() {
        if (this.#closing && !this.#active) {
            this.#closing = false;
            host.poll(() => this.emit('close'));
        }
    }
    closeIdleConnections() {}
    closeAllConnections() {}
    setTimeout() {
        return this;
    }
    ref() {
        return this;
    }
    unref() {
        return this;
    }
    async [Symbol.asyncDispose]() {
        await new Promise(resolve => this.close(resolve));
    }
    accept(method, url, headers, body, deliver, refuse) {
        this.#active++;
        const socket = new Socket();
        socket.localPort = this.port;
        const req = new IncomingMessage(socket);
        req.method = method;
        req.url = url;
        req.addHeaders(headers);
        const res = new ServerResponse(req, deliver);
        const leave = () => {
            this.#active--;
            this.#check();
        };
        let isDone = false;
        const finish = () => {
            if (isDone) return;
            isDone = true;
            leave();
        };
        res.on('finish', finish);
        socket.once('close', () => {
            finish();
            const isEarly = !res.writableFinished;
            if (isEarly) refuse(codeError(Error, 'UND_ERR_SOCKET', 'other side closed'));
            if (isEarly) {
                res.destroyed ||= true;
                res.emit('close');
                req.emit('close');
            }
        });
        let isStarted = false;
        req.start = () => {
            if (isStarted) return;
            isStarted = true;
            (async () => {
                if (body) for await (const chunk of body) req.push(Buffer.from(chunk));
                req.complete = true;
                req.push(null);
            })();
        };
        if (!body) req.complete = true;
        this.emit('request', req, res);
        return socket;
    }
}
export const createServer = (options, handler) => new Server(options, handler);

function failFetch(code, message, more) {
    const error = new TypeError('fetch failed');
    error.cause = codeError(Error, code, message, more);
    Object.defineProperty(error, 'cause', {enumerable: false});
    return error;
}

/** Requests stay inside the program: they reach only the servers that it has started. */
export async function fetch(input, init) {
    const request = new Request(input, init);
    const url = new URL(request.url);
    const {signal} = request;
    signal?.throwIfAborted();
    const port = Number(url.port || (url.protocol === 'https:' ? 443 : 80));
    if (!['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(url.hostname)) {
        throw failFetch('ENOTFOUND', `getaddrinfo ENOTFOUND ${url.hostname}`, {
            errno: -3008,
            syscall: 'getaddrinfo',
            hostname: url.hostname,
        });
    }
    const {headers} = request;
    const all = new Headers([
        ['host', url.host],
        ['connection', request.method === 'HEAD' ? 'close' : 'keep-alive'],
        ['accept', headers.get('accept') ?? '*/*'],
        ['accept-language', headers.get('accept-language') ?? '*'],
        ['sec-fetch-mode', 'cors'],
        ['user-agent', headers.get('user-agent') ?? 'node'],
        ['accept-encoding', headers.get('accept-encoding') ?? 'gzip, deflate'],
    ]);
    // A request that asks "is my copy fresh?" itself does not want an answer from a cache on the way.
    if (['if-none-match', 'if-modified-since'].some(name => headers.has(name))) {
        all.set('pragma', 'no-cache');
        all.set('cache-control', 'no-cache');
    }
    for (const [name, value] of headers) all.set(name, value);
    if (request.body?.size !== undefined) all.set('content-length', request.body.size);
    else if (request.body) all.set('transfer-encoding', 'chunked');
    else if (['POST', 'PUT', 'PATCH'].includes(request.method)) all.set('content-length', 0);

    const response = await new Promise((resolve, reject) => {
        host.poll(() => {
            const server = servers.get(port);
            if (!server)
                return reject(
                    failFetch('ECONNREFUSED', `connect ECONNREFUSED 127.0.0.1:${port}`, {
                        errno: -111,
                        syscall: 'connect',
                        address: '127.0.0.1',
                        port,
                    }),
                );
            let answer;
            const deliver = result => {
                answer = result;
                host.poll(() => resolve(result));
            };
            const refuse = cause => {
                const error = Object.defineProperty(new TypeError(answer ? 'terminated' : 'fetch failed'), 'cause', {
                    value: cause,
                });
                if (answer) answer.body?.fail(error);
                else reject(error);
            };
            const socket = server.accept(request.method, url.pathname + url.search, all, request.body, deliver, refuse);
            signal?.addEventListener('abort', () => {
                reject(signal.reason);
                answer?.body?.fail(signal.reason);
                socket.destroy();
            });
        });
    });
    response.url = url.href.replace(/#.*$/, '');
    const location = response.headers.get('location');
    if (![301, 302, 303, 307, 308].includes(response.status) || !location || request.redirect === 'manual')
        return response;
    if (request.redirect === 'error') throw failFetch('ERR_REDIRECT', 'unexpected redirect');
    const isGet = response.status === 303 || ([301, 302].includes(response.status) && request.method === 'POST');
    const count = (init?.redirects ?? 0) + 1;
    if (count > 20) throw failFetch('ERR_REDIRECTS', 'redirect count exceeded');
    const next = await fetch(new URL(location, url), {
        ...init,
        headers,
        redirects: count,
        ...(isGet ? {method: 'GET', body: undefined} : {method: request.method}),
    });
    next.redirected = true;
    return next;
}

/** The older client: `http.request` and `http.get`. */
class ClientRequest extends OutgoingMessage {
    #chunks = [];
    constructor(target, options, done) {
        super();
        const settings = typeof options === 'object' ? options : {};
        const listener = typeof options === 'function' ? options : done;
        const base = typeof target === 'string' || target instanceof URL ? new URL(String(target)) : undefined;
        const from = base ? settings : target;
        this.method = from.method ?? 'GET';
        this.address =
            base?.href ?? `http://${from.hostname ?? from.host ?? 'localhost'}:${from.port ?? 80}${from.path ?? '/'}`;
        for (const [name, value] of Object.entries(from.headers ?? {})) this.setHeader(name, value);
        if (listener) this.once('response', listener);
    }
    _write(chunk, encoding, done) {
        this.#chunks.push(chunk);
        done();
    }
    _final(done) {
        done();
        const headers = Object.fromEntries([...this.fields.values()].map(([name, value]) => [name, String(value)]));
        const body = this.#chunks.length ? Buffer.concat(this.#chunks) : undefined;
        fetch(this.address, {method: this.method, headers, body, redirect: 'manual'}).then(
            response => {
                const message = new IncomingMessage(new Socket());
                message.statusCode = response.status;
                message.statusMessage = response.statusText;
                message.addHeaders(response.headers);
                message.start = () => {
                    message.start = undefined;
                    (async () => {
                        if (response.body) for await (const chunk of response.body) message.push(Buffer.from(chunk));
                        message.complete = true;
                        message.push(null);
                    })();
                };
                host.poll(() => this.emit('response', message));
            },
            error => host.poll(() => this.emit('error', error.cause ?? error)),
        );
    }
}
export const request = (target, options, done) => new ClientRequest(target, options, done);
export const get = (target, options, done) => request(target, options, done).end();
export const http = {
    STATUS_CODES,
    METHODS,
    IncomingMessage,
    OutgoingMessage,
    ServerResponse,
    Server,
    ClientRequest,
    createServer,
    request,
    get,
    globalAgent: {},
    maxHeaderSize: 16384,
    Agent: class Agent {},
};
