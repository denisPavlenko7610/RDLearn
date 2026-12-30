import {codeError, host} from './host.js';
import {parseEnv} from './process.js';
import {TextDecoder, TextEncoder} from './web.js';

export const inspect = Object.assign(value => host.show(value, typeof value === 'string' ? 1 : 0), {
    custom: host.inspect,
    defaultOptions: {},
});

export function format(...values) {
    if (typeof values[0] !== 'string') return values.map(value => host.show(value)).join(' ');
    const [text, ...rest] = values;
    const used = text.replace(/%[sdifjoOc%]/g, mark => {
        if (mark === '%%') return '%';
        if (!rest.length) return mark;
        const value = rest.shift();
        if (mark === '%s') return typeof value === 'string' ? value : host.show(value);
        if (mark === '%d') return String(Number(value));
        if (mark === '%i') return String(Number.parseInt(value, 10));
        if (mark === '%f') return String(Number.parseFloat(value));
        if (mark === '%j') return JSON.stringify(value);
        return mark === '%c' ? '' : host.show(value, typeof value === 'string' ? 1 : 0);
    });
    return [used, ...rest.map(value => host.show(value))].join(' ');
}

const custom = Symbol.for('nodejs.util.promisify.custom');
export function promisify(action) {
    if (typeof action !== 'function') {
        throw codeError(
            TypeError,
            'ERR_INVALID_ARG_TYPE',
            `The "original" argument must be of type function. Received ${host.show(action)}`,
        );
    }
    if (action[custom]) return action[custom];
    return function (...values) {
        return new Promise((resolve, reject) => {
            action.call(this, ...values, (error, result) => (error ? reject(error) : resolve(result)));
        });
    };
}
promisify.custom = custom;

export const callbackify =
    action =>
    (...values) => {
        const done = values.pop();
        action(...values).then(
            result => host.nextTick(() => done(null, result)),
            error => host.nextTick(() => done(error)),
        );
    };

/** Strict equality of `assert` and `util`. */
export function isDeepStrictEqual(left, right, seen = new Map()) {
    if (Object.is(left, right)) return true;
    if (typeof left !== 'object' || typeof right !== 'object' || !left || !right) return false;
    if (Object.getPrototypeOf(left) !== Object.getPrototypeOf(right)) return false;
    if (seen.get(left) === right) return true;
    seen.set(left, right);
    if (left instanceof Date) return left.getTime() === right.getTime();
    if (left instanceof RegExp) return String(left) === String(right);
    if (left instanceof Error && (left.name !== right.name || left.message !== right.message)) return false;
    if (left instanceof Map) {
        return (
            left.size === right.size &&
            [...left].every(([key, value]) => right.has(key) && isDeepStrictEqual(value, right.get(key), seen))
        );
    }
    if (left instanceof Set) {
        return (
            left.size === right.size &&
            [...left].every(value => right.has(value) || [...right].some(item => isDeepStrictEqual(value, item, seen)))
        );
    }
    const names = Object.keys(left);
    return (
        names.length === Object.keys(right).length &&
        names.every(name => Object.hasOwn(right, name) && isDeepStrictEqual(left[name], right[name], seen))
    );
}

export function parseArgs({args, options = {}, strict = true, allowPositionals = !strict} = {}) {
    const values = Object.create(null);
    const positionals = [];
    const list = [...(args ?? [])];
    for (const [name, option] of Object.entries(options))
        if (option.default !== undefined) values[name] = option.default;
    while (list.length) {
        const item = list.shift();
        if (item === '--') {
            positionals.push(...list.splice(0));
            break;
        }
        if (!item.startsWith('-') || item === '-') {
            if (!allowPositionals)
                throw codeError(
                    TypeError,
                    'ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL',
                    `Unexpected argument '${item}'. This command does not take positional arguments`,
                );
            positionals.push(item);
            continue;
        }
        const [mark, given] = item.startsWith('--') ? item.slice(2).split(/=(.*)/s) : [item.slice(1)];
        const name = item.startsWith('--') ? mark : Object.keys(options).find(key => options[key].short === mark);
        const option = options[name];
        if (!option && strict) throw codeError(TypeError, 'ERR_PARSE_ARGS_UNKNOWN_OPTION', `Unknown option '${item}'`);
        let value = true;
        if (option?.type === 'string') {
            value = given ?? list.shift();
            if (value === undefined)
                throw codeError(
                    TypeError,
                    'ERR_PARSE_ARGS_INVALID_OPTION_VALUE',
                    `Option '--${name} <value>' argument missing`,
                );
        }
        if (option?.multiple)
            values[name] = [
                ...(Array.isArray(values[name]) && values[name] !== option.default ? values[name] : []),
                value,
            ];
        else values[name ?? mark] = value;
    }
    return {values, positionals};
}

const isType = Type => value => value instanceof Type;
export const util = {
    inspect,
    format,
    promisify,
    callbackify,
    isDeepStrictEqual,
    parseArgs,
    parseEnv,
    TextDecoder,
    TextEncoder,
    /** The output is not a terminal here, and Node writes no colors to such an output. */
    styleText: (style, text) => text,
    stripVTControlCharacters: text => text.replace(/\u001b\[[\d;]*m/g, ''),
    inherits(child, parent) {
        Object.defineProperty(child, 'super_', {value: parent, writable: true, configurable: true});
        Object.setPrototypeOf(child.prototype, parent.prototype);
    },
    deprecate: action => action,
    debuglog: () => Object.assign(() => {}, {enabled: false}),
    types: {
        isPromise: isType(Promise),
        isDate: isType(Date),
        isRegExp: isType(RegExp),
        isMap: isType(Map),
        isSet: isType(Set),
        isNativeError: isType(Error),
        isTypedArray: value => ArrayBuffer.isView(value) && !(value instanceof DataView),
        isUint8Array: isType(Uint8Array),
        isAnyArrayBuffer: isType(ArrayBuffer),
        isAsyncFunction: value => typeof value === 'function' && value.constructor.name === 'AsyncFunction',
        isProxy: () => false,
    },
};
