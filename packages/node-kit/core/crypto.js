import {Buffer} from 'buffer';
import {codeError, host} from './host.js';
import {toBuffer} from './web.js';

const sizes = {sha256: 32, sha1: 20, md5: 16, sha512: 64};
function check(name) {
    if (!Object.hasOwn(sizes, name)) throw codeError(Error, 'ERR_OSSL_EVP_UNSUPPORTED', 'Digest method not supported');
}
const give = (bytes, encoding) => (encoding && encoding !== 'buffer' ? bytes.toString(encoding) : bytes);

class Hash {
    #parts = [];
    #finish;
    constructor(finish) {
        this.#finish = finish;
    }
    update(value, encoding) {
        this.#parts.push(typeof value === 'string' ? Buffer.from(value, encoding ?? 'utf8') : toBuffer(value));
        return this;
    }
    digest(encoding) {
        if (!this.#parts) throw codeError(Error, 'ERR_CRYPTO_HASH_FINALIZED', 'Digest already called');
        const bytes = Buffer.from(this.#finish(Buffer.concat(this.#parts)));
        this.#parts = undefined;
        return give(bytes, encoding);
    }
}
export const createHash = name => (check(name), new Hash(bytes => host.digest(name, bytes)));
export const createHmac = (name, key) => (check(name), new Hash(bytes => host.hmac(name, toBuffer(key), bytes)));
export const hash = (name, value, encoding = 'hex') => createHash(name).update(value).digest(encoding);

export const scryptSync = (
    password,
    salt,
    length,
    {N, cost = N ?? 16384, r, blockSize = r ?? 8, p, parallelization = p ?? 1} = {},
) => Buffer.from(host.scrypt(toBuffer(password), toBuffer(salt), length, cost, blockSize, parallelization));
export const pbkdf2Sync = (password, salt, iterations, length, name) => (
    check(name),
    Buffer.from(host.pbkdf2(name, toBuffer(password), toBuffer(salt), iterations, length))
);
/** The work of these goes on outside the event loop, so the answer comes later. */
const later =
    action =>
    (...values) => {
        const done = values.pop();
        host.poll(() => {
            let result;
            try {
                result = action(...values);
            } catch (error) {
                return done(error);
            }
            done(null, result);
        });
    };
export const randomBytes = (size, done) =>
    done ? later(() => randomBytes(size))(done) : Buffer.from(host.random(size));
export function randomInt(first, second) {
    const [from, to] = typeof second === 'number' ? [first, second] : [0, first];
    return from + (Buffer.from(host.random(6)).readUIntBE(0, 6) % (to - from));
}
export function randomUUID() {
    const bytes = randomBytes(16);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    return bytes.toString('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}
export function timingSafeEqual(left, right) {
    if (left.length !== right.length)
        throw codeError(
            RangeError,
            'ERR_CRYPTO_TIMING_SAFE_EQUAL_LENGTH',
            'Input buffers must have the same byte length',
        );
    return left.every((byte, index) => byte === right[index]);
}
export const webcrypto = {
    randomUUID,
    getRandomValues(array) {
        new Uint8Array(array.buffer, array.byteOffset, array.byteLength).set(host.random(array.byteLength));
        return array;
    },
};
export const crypto = {
    createHash,
    createHmac,
    hash,
    scryptSync,
    pbkdf2Sync,
    scrypt: later(scryptSync),
    pbkdf2: later(pbkdf2Sync),
    randomBytes,
    randomInt,
    randomUUID,
    timingSafeEqual,
    webcrypto,
    getHashes: () => Object.keys(sizes),
};
