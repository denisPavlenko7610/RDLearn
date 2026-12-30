import {Buffer} from 'buffer';
import {codeError, host} from './host.js';

export class DOMException extends Error {
    constructor(message = '', name = 'Error') {
        super(message);
        Object.defineProperty(this, 'name', {value: name, configurable: true});
    }
}

export class Event {
    constructor(type, {cancelable = false} = {}) {
        this.type = type;
        this.cancelable = cancelable;
        this.defaultPrevented = false;
    }
    preventDefault() {
        if (this.cancelable) this.defaultPrevented = true;
    }
}

export class EventTarget {
    #listeners = new Map();
    addEventListener(type, listener, options = {}) {
        const listeners = this.#listeners.get(type) ?? [];
        if (listeners.some(item => item.listener === listener)) return;
        this.#listeners.set(type, [...listeners, {listener, once: options.once === true}]);
    }
    removeEventListener(type, listener) {
        this.#listeners.set(
            type,
            (this.#listeners.get(type) ?? []).filter(item => item.listener !== listener),
        );
    }
    dispatchEvent(event) {
        event.target = this;
        this['on' + event.type]?.(event);
        for (const {listener, once} of this.#listeners.get(event.type) ?? []) {
            if (once) this.removeEventListener(event.type, listener);
            (listener.handleEvent ?? listener).call(listener.handleEvent ? listener : this, event);
        }
        return !event.defaultPrevented;
    }
}

const abortError = () => new DOMException('This operation was aborted', 'AbortError');
let trigger;
export class AbortSignal extends EventTarget {
    aborted = false;
    reason = undefined;
    static {
        trigger = (signal, reason) => {
            if (signal.aborted) return;
            signal.aborted = true;
            signal.reason = reason;
            signal.dispatchEvent(new Event('abort'));
        };
    }
    throwIfAborted() {
        if (this.aborted) throw this.reason;
    }
    static abort(reason = abortError()) {
        const signal = new AbortSignal();
        trigger(signal, reason);
        return signal;
    }
    static timeout(delay) {
        const signal = new AbortSignal();
        setTimeout(
            () => trigger(signal, new DOMException('The operation was aborted due to timeout', 'TimeoutError')),
            delay,
        ).unref();
        return signal;
    }
    static any(signals) {
        const signal = new AbortSignal();
        for (const item of signals) {
            if (item.aborted) trigger(signal, item.reason);
            else item.addEventListener('abort', () => trigger(signal, item.reason));
        }
        return signal;
    }
}
export class AbortController {
    signal = new AbortSignal();
    abort(reason = abortError()) {
        trigger(this.signal, reason);
    }
}

/** Form encoding: a space is a plus, and more characters are escaped than `encodeURIComponent` does. */
const encodeForm = text =>
    encodeURIComponent(text).replace(/[!'()~]|%20/g, part =>
        part === '%20' ? '+' : '%' + part.charCodeAt(0).toString(16).toUpperCase(),
    );
function decodeForm(text) {
    try {
        return decodeURIComponent(text.replaceAll('+', ' '));
    } catch {
        return text;
    }
}

let setChange;
export class URLSearchParams {
    #items = [];
    #change = () => {};
    static {
        setChange = (params, items, change) => {
            if (items) params.#items = items;
            params.#change = change;
        };
    }
    constructor(init = '') {
        if (typeof init === 'string') this.#items = URLSearchParams.parse(init);
        else {
            const pairs = typeof init[Symbol.iterator] === 'function' ? [...init] : Object.entries(init);
            this.#items = pairs.map(([name, value]) => [String(name), String(value)]);
        }
    }
    static parse(text) {
        return text
            .replace(/^\?/, '')
            .split('&')
            .filter(Boolean)
            .map(part => {
                const [name, ...rest] = part.split('=');
                return [decodeForm(name), decodeForm(rest.join('='))];
            });
    }
    get size() {
        return this.#items.length;
    }
    get(name) {
        return this.#items.find(([key]) => key === name)?.[1] ?? null;
    }
    getAll(name) {
        return this.#items.filter(([key]) => key === name).map(([, value]) => value);
    }
    has(name) {
        return this.#items.some(([key]) => key === name);
    }
    append(name, value) {
        this.#items.push([String(name), String(value)]);
        this.#change();
    }
    set(name, value) {
        const index = this.#items.findIndex(([key]) => key === name);
        if (index < 0) return this.append(name, value);
        this.#items = this.#items.filter(([key], place) => key !== name || place === index);
        this.#items[index] = [name, String(value)];
        this.#change();
    }
    delete(name) {
        this.#items = this.#items.filter(([key]) => key !== name);
        this.#change();
    }
    sort() {
        this.#items.sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
        this.#change();
    }
    forEach(action) {
        for (const [name, value] of this.#items) action(value, name, this);
    }
    *entries() {
        yield* this.#items.map(item => [...item]);
    }
    *keys() {
        for (const [name] of this.#items) yield name;
    }
    *values() {
        for (const [, value] of this.#items) yield value;
    }
    [Symbol.iterator]() {
        return this.entries();
    }
    toString() {
        return this.#items.map(([name, value]) => encodeForm(name) + '=' + encodeForm(value)).join('&');
    }
    [host.inspect]() {
        const items = this.#items.map(([name, value]) => `${host.show(name, 1)} => ${host.show(value, 1)}`);
        return `URLSearchParams {${items.length ? ` ${items.join(', ')} ` : ''}}`;
    }
}

const urlParts = [
    'href',
    'origin',
    'protocol',
    'username',
    'password',
    'host',
    'hostname',
    'port',
    'pathname',
    'search',
    'hash',
];
export class URL {
    #parts;
    #params = new URLSearchParams();
    constructor(input, base) {
        const parts = host.parseUrl(String(input), base === undefined ? undefined : String(base));
        if (!parts)
            throw codeError(TypeError, 'ERR_INVALID_URL', 'Invalid URL', {
                input: String(input),
                ...(base && {base: String(base)}),
            });
        this.#update(parts);
    }
    #update(parts) {
        this.#parts = parts;
        setChange(this.#params, URLSearchParams.parse(parts.search), () => {
            const search = this.#params.toString();
            this.#parts = host.changeUrl(this.#parts.href, 'search', search);
        });
    }
    get searchParams() {
        return this.#params;
    }
    static canParse(input, base) {
        return host.parseUrl(String(input), base === undefined ? undefined : String(base)) !== null;
    }
    static parse(input, base) {
        return URL.canParse(input, base) ? new URL(input, base) : null;
    }
    toString() {
        return this.#parts.href;
    }
    toJSON() {
        return this.#parts.href;
    }
    [host.inspect]() {
        const lines = [
            ...urlParts.slice(0, -1).map(name => [name, this.#parts[name]]),
            ['searchParams', this.#params],
            ['hash', this.#parts.hash],
        ];
        return `URL {\n${lines.map(([name, value]) => `  ${name}: ${host.show(value, 1)}`).join(',\n')}\n}`;
    }
    static {
        for (const name of urlParts) {
            Object.defineProperty(URL.prototype, name, {
                get() {
                    return this.#parts[name];
                },
                set(value) {
                    if (name !== 'origin') this.#update(host.changeUrl(this.#parts.href, name, String(value)));
                },
                enumerable: true,
                configurable: true,
            });
        }
    }
}

export class TextEncoder {
    encoding = 'utf-8';
    encode(text = '') {
        return new Uint8Array(Buffer.from(String(text), 'utf8'));
    }
}
export class TextDecoder {
    encoding = 'utf-8';
    #rest = Buffer.alloc(0);
    decode(bytes, {stream = false} = {}) {
        const all = Buffer.concat([this.#rest, bytes ? toBuffer(bytes) : Buffer.alloc(0)]);
        // A letter can be cut between two pieces of a stream.
        let end = all.length;
        if (stream) {
            let start = end - 1;
            while (start >= 0 && end - start < 4 && (all[start] & 0xc0) === 0x80) start--;
            const size = all[start] >= 0xf0 ? 4 : all[start] >= 0xe0 ? 3 : all[start] >= 0xc0 ? 2 : 1;
            if (start >= 0 && start + size > end) end = start;
        }
        this.#rest = all.subarray(end);
        return all.toString('utf8', 0, end).replace(/^\ufeff/, '');
    }
}

export function toBuffer(value) {
    if (typeof value === 'string') return Buffer.from(value, 'utf8');
    if (Buffer.isBuffer(value)) return value;
    if (ArrayBuffer.isView(value)) return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
    if (value instanceof ArrayBuffer) return Buffer.from(value);
    return Buffer.from(String(value), 'utf8');
}

export function structuredClone(value) {
    const copies = new Map();
    const copy = item => {
        if (typeof item === 'function' || typeof item === 'symbol') {
            throw new DOMException(
                `${typeof item === 'function' ? Function.prototype.toString.call(item) : String(item)} could not be cloned.`,
                'DataCloneError',
            );
        }
        if (typeof item !== 'object' || item === null) return item;
        if (copies.has(item)) return copies.get(item);
        const keep = result => (copies.set(item, result), result);
        if (item instanceof Date) return keep(new Date(item));
        if (item instanceof RegExp) return keep(new RegExp(item));
        if (item instanceof ArrayBuffer) return keep(item.slice(0));
        if (ArrayBuffer.isView(item)) return keep(Uint8Array.from(item));
        if (item instanceof Map) {
            const result = keep(new Map());
            for (const [key, part] of item) result.set(copy(key), copy(part));
            return result;
        }
        if (item instanceof Set) {
            const result = keep(new Set());
            for (const part of item) result.add(copy(part));
            return result;
        }
        if (item instanceof Error)
            return keep(
                Object.assign(Object.create(Object.getPrototypeOf(item)), {name: item.name, message: item.message}),
            );
        const result = keep(Array.isArray(item) ? new Array(item.length) : {});
        for (const key of Object.keys(item)) result[key] = copy(item[key]);
        return result;
    };
    return copy(value);
}
