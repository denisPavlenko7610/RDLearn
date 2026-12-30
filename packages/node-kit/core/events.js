import {codeError, host} from './host.js';

function checkListener(listener) {
    if (typeof listener === 'function') return;
    const got =
        listener === undefined || listener === null
            ? String(listener)
            : `type ${typeof listener} (${host.show(listener)})`;
    throw codeError(
        TypeError,
        'ERR_INVALID_ARG_TYPE',
        `The "listener" argument must be of type function. Received ${got}`,
    );
}

/** A function and not a class, because old packages call it without `new`. */
export function EventEmitter() {
    EventEmitter.init.call(this);
}

const hidden = (target, name, value) =>
    Object.defineProperty(target, name, {value, writable: true, configurable: true, enumerable: false});

EventEmitter.init = function () {
    if (!Object.hasOwn(this, '_events') || !this._events) {
        hidden(this, '_events', Object.create(null));
        hidden(this, '_maxListeners', undefined);
    }
};
EventEmitter.defaultMaxListeners = 10;

function add(emitter, name, listener, first) {
    checkListener(listener);
    if (!Object.hasOwn(emitter, '_events') || !emitter._events) EventEmitter.init.call(emitter);
    if (emitter._events.newListener) emitter.emit('newListener', name, listener.listener ?? listener);
    const listeners = (emitter._events[name] ??= []);
    if (first) listeners.unshift(listener);
    else listeners.push(listener);
    const limit = emitter.getMaxListeners();
    if (limit > 0 && listeners.length > limit && !listeners.warned) {
        listeners.warned = true;
        console.error(
            `(node) MaxListenersExceededWarning: Possible EventEmitter memory leak detected. ${listeners.length} ${String(name)} listeners added to [${emitter.constructor?.name}]. MaxListeners is ${limit}. Use emitter.setMaxListeners() to increase limit`,
        );
    }
    return emitter;
}

function wrapOnce(emitter, name, listener) {
    checkListener(listener);
    const wrapper = (...values) => {
        emitter.removeListener(name, wrapper);
        return listener.apply(emitter, values);
    };
    wrapper.listener = listener;
    return wrapper;
}

const methods = {
    on(name, listener) {
        return add(this, name, listener, false);
    },
    prependListener(name, listener) {
        return add(this, name, listener, true);
    },
    once(name, listener) {
        return add(this, name, wrapOnce(this, name, listener), false);
    },
    prependOnceListener(name, listener) {
        return add(this, name, wrapOnce(this, name, listener), true);
    },
    removeListener(name, listener) {
        checkListener(listener);
        const listeners = this._events?.[name];
        const index = listeners?.findLastIndex(item => item === listener || item.listener === listener) ?? -1;
        if (index < 0) return this;
        // `emit` goes on with the list it has started with.
        if (listeners.length === 1) delete this._events[name];
        else this._events[name] = listeners.toSpliced(index, 1);
        if (this._events.removeListener) this.emit('removeListener', name, listener);
        return this;
    },
    removeAllListeners(name) {
        if (!this._events) return this;
        if (name === undefined) this._events = Object.create(null);
        else delete this._events[name];
        return this;
    },
    emit(name, ...values) {
        const listeners = this._events?.[name];
        if (!listeners?.length) {
            if (name !== 'error') return false;
            const [error] = values;
            if (error instanceof Error) throw error;
            throw codeError(Error, 'ERR_UNHANDLED_ERROR', `Unhandled error. (${host.show(error, 1)})`, {
                context: error,
            });
        }
        for (const listener of listeners.slice()) listener.apply(this, values);
        return true;
    },
    listenerCount(name, listener) {
        const listeners = this._events?.[name] ?? [];
        return listener ? listeners.filter(item => (item.listener ?? item) === listener).length : listeners.length;
    },
    listeners(name) {
        return (this._events?.[name] ?? []).map(item => item.listener ?? item);
    },
    rawListeners(name) {
        return [...(this._events?.[name] ?? [])];
    },
    eventNames() {
        return Reflect.ownKeys(this._events ?? {});
    },
    setMaxListeners(count) {
        hidden(this, '_maxListeners', count);
        return this;
    },
    getMaxListeners() {
        return this._maxListeners ?? EventEmitter.defaultMaxListeners;
    },
};
for (const [name, method] of Object.entries(methods)) hidden(EventEmitter.prototype, name, method);
hidden(EventEmitter.prototype, 'addListener', methods.on);
hidden(EventEmitter.prototype, 'off', methods.removeListener);

const isTarget = emitter => typeof emitter.addEventListener === 'function';

export function once(emitter, name, {signal} = {}) {
    return new Promise((resolve, reject) => {
        if (signal?.aborted) return reject(signal.reason);
        if (isTarget(emitter)) return emitter.addEventListener(name, event => resolve([event]), {once: true});
        const stop = () => {
            emitter.removeListener(name, done);
            emitter.removeListener('error', fail);
            signal?.removeEventListener('abort', abort);
        };
        const done = (...values) => (stop(), resolve(values));
        const fail = error => (stop(), reject(error));
        const abort = () => fail(signal.reason);
        emitter.once(name, done);
        if (name !== 'error') emitter.once('error', fail);
        signal?.addEventListener('abort', abort);
    });
}

/** `for await (const [value] of on(emitter, 'name'))` */
export function on(emitter, name, {signal} = {}) {
    const ready = [];
    const waiting = [];
    let failure;
    let finished = false;
    const handle = (...values) =>
        waiting.length ? waiting.shift().resolve({value: values, done: false}) : ready.push(values);
    const fail = error => (waiting.length ? waiting.shift().reject(error) : (failure = error));
    emitter.on(name, handle);
    if (name !== 'error') emitter.on('error', fail);
    signal?.addEventListener('abort', () => fail(signal.reason));
    const stop = () => {
        finished = true;
        emitter.removeListener(name, handle);
        emitter.removeListener('error', fail);
        while (waiting.length) waiting.shift().resolve({value: undefined, done: true});
        return Promise.resolve({value: undefined, done: true});
    };
    return {
        next() {
            if (ready.length) return Promise.resolve({value: ready.shift(), done: false});
            if (failure) {
                const error = failure;
                failure = undefined;
                return Promise.reject(error);
            }
            if (finished) return Promise.resolve({value: undefined, done: true});
            return new Promise((resolve, reject) => waiting.push({resolve, reject}));
        },
        return: stop,
        throw: stop,
        [Symbol.asyncIterator]() {
            return this;
        },
    };
}

const statics = {
    EventEmitter,
    once,
    on,
    getMaxListeners: emitter => emitter.getMaxListeners(),
    errorMonitor: Symbol('events.errorMonitor'),
};
Object.assign(EventEmitter, statics);
export const events = EventEmitter;
