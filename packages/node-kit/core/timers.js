import {EventEmitter} from './events.js';
import {host} from './host.js';

const {setTimeout: start, clearTimeout: stop, setInterval: repeat} = globalThis;
class Timeout {
    constructor(id) {
        Object.defineProperty(this, 'id', {value: id});
    }
    unref() {
        host.unref(this.id, true);
        return this;
    }
    ref() {
        host.unref(this.id, false);
        return this;
    }
    hasRef() {
        return !host.isUnref(this.id);
    }
    refresh() {
        return this;
    }
    close() {
        stop(this.id);
    }
    [Symbol.toPrimitive]() {
        return this.id;
    }
    [Symbol.dispose]() {
        stop(this.id);
    }
}
const clear = timer => stop(timer?.id ?? timer);
export const timers = {
    setTimeout: (action, delay, ...values) => new Timeout(start(action, delay, ...values)),
    setInterval: (action, delay, ...values) => new Timeout(repeat(action, delay, ...values)),
    clearTimeout: clear,
    clearInterval: clear,
    setImmediate: (action, ...values) => host.setImmediate(() => action(...values)),
    clearImmediate: immediate => host.clearImmediate(immediate),
};

function wait(delay, value, {signal} = {}) {
    return new Promise((resolve, reject) => {
        const abort = () => {
            clear(timer);
            reject(
                Object.assign(new Error('The operation was aborted', {cause: signal.reason}), {
                    name: 'AbortError',
                    code: 'ABORT_ERR',
                }),
            );
        };
        let timer;
        if (signal?.aborted) return abort();
        timer = timers.setTimeout(() => {
            signal?.removeEventListener('abort', abort);
            resolve(value);
        }, delay);
        signal?.addEventListener('abort', abort);
    });
}
export const timersPromises = {
    setTimeout: wait,
    setImmediate: value => new Promise(resolve => timers.setImmediate(resolve, value)),
    async *setInterval(delay, value) {
        for (;;) {
            await wait(delay);
            yield value;
        }
    },
    scheduler: {
        wait: (delay, options) => wait(delay, undefined, options),
        yield: () => new Promise(resolve => timers.setImmediate(resolve)),
    },
};
Object.defineProperty(timers.setTimeout, Symbol.for('nodejs.util.promisify.custom'), {value: wait});

/** `node:async_hooks`: a value that follows a request through its `await`s is out of reach of the kit. */
export class AsyncResource extends EventEmitter {
    runInAsyncScope(action, target, ...values) {
        return action.apply(target, values);
    }
    static bind = action => action;
    bind = action => action;
    emitDestroy() {
        return this;
    }
}
