/** The runner gives an `ask` for what only the browser can do, and the queues of the event loop: see `node-host.ts`. */
const raw = globalThis[Symbol.for('rdlearn.host')];

const toHex = bytes => {
    let text = '';
    for (const byte of bytes) text += byte.toString(16).padStart(2, '0');
    return text;
};
const fromHex = text => {
    const bytes = new Uint8Array(text.length / 2);
    for (let index = 0; index < bytes.length; index++)
        bytes[index] = Number.parseInt(text.slice(index * 2, index * 2 + 2), 16);
    return bytes;
};
/** Values that JSON does not have go with a mark. */
function pack(name, value) {
    // A Buffer turns itself into a list for JSON before the function sees it.
    const original = this[name];
    if (ArrayBuffer.isView(original)) return {$: 'bytes', value: toHex(original)};
    return typeof value === 'bigint' ? {$: 'bigint', value: String(value)} : value;
}
const unpack = (name, value) =>
    value?.$ === 'bytes' ? fromHex(value.value) : value?.$ === 'bigint' ? BigInt(value.value) : value;
const ask = (name, ...values) => JSON.parse(raw.ask(name, JSON.stringify(values, pack)), unpack);

export const host = {
    ...raw,
    inspect: Symbol.for('nodejs.util.inspect.custom'),
    /** A text inside a value has quotes, and alone it has none. */
    show: (value, isInside) => (isInside ? raw.show(value, 0, [undefined]) : raw.show(value)),
    parseUrl: (input, base) => ask('parseUrl', input, base),
    changeUrl: (href, part, value) => ask('changeUrl', href, part, value),
    digest: (name, bytes) => ask('digest', name, bytes),
    hmac: (name, key, bytes) => ask('hmac', name, key, bytes),
    pbkdf2: (...values) => ask('pbkdf2', ...values),
    scrypt: (...values) => ask('scrypt', ...values),
    random: size => ask('random', size),
    hex: size => toHex(ask('random', size)),
    memory: () => ask('memory'),
    exit: () => ask('exit'),
    sqlite: {
        open: name => ask('openDatabase', name),
        ask: (id, action, sql, parameters) => ask('askDatabase', id, action, sql, parameters),
    },
};

/** The shape of Node's own errors: a code beside the message. */
export function codeError(ErrorType, code, message, more = {}) {
    const error = new ErrorType(message);
    Object.assign(error, {code, ...more});
    return error;
}
