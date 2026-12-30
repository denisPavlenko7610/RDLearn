/** Hashes of `node:crypto`: Web Crypto only answers later, and Node has calls that answer at once. */
export type DigestName = 'sha256' | 'sha1' | 'md5' | 'sha512';

const blockSizes: Record<DigestName, number> = {md5: 64, sha1: 64, sha256: 64, sha512: 128};
const rotateLeft = (value: number, count: number) => (value << count) | (value >>> (32 - count));
const rotateRight = (value: number, count: number) => (value >>> count) | (value << (32 - count));

/** The fractional parts of roots of the first primes, as the standard defines the constants. */
function primes(count: number) {
    const found: number[] = [];
    for (let number = 2; found.length < count; number++) {
        if (found.every(prime => number % prime)) found.push(number);
    }
    return found;
}
function rootBits(value: number, degree: 2n | 3n, bits: bigint) {
    // The integer root of value * 2^(degree * bits), without its whole part.
    const target = BigInt(value) << (degree * bits);
    let low = 0n;
    let high = 1n << (bits + 6n);
    while (low < high) {
        const middle = (low + high + 1n) >> 1n;
        if (middle ** degree <= target) low = middle;
        else high = middle - 1n;
    }
    return low & ((1n << bits) - 1n);
}
const start256 = primes(8).map(prime => Number(rootBits(prime, 2n, 32n)) | 0);
const keys256 = primes(64).map(prime => Number(rootBits(prime, 3n, 32n)) | 0);
let keys512: bigint[] | undefined;
const keysMd5 = Array.from({length: 64}, (_, index) => Math.floor(Math.abs(Math.sin(index + 1)) * 2 ** 32) | 0);
const shiftsMd5 = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];

function pad(bytes: Uint8Array, name: DigestName) {
    const block = blockSizes[name];
    const tail = block / 8;
    const result = new Uint8Array(Math.ceil((bytes.length + 1 + tail) / block) * block);
    result.set(bytes);
    result[bytes.length] = 0x80;
    const view = new DataView(result.buffer);
    view.setBigUint64(result.length - 8, BigInt(bytes.length) * 8n, name === 'md5');
    return view;
}
function join(words: ArrayLike<number>, littleEndian = false) {
    const view = new DataView(new ArrayBuffer(words.length * 4));
    for (let index = 0; index < words.length; index++) view.setInt32(index * 4, words[index], littleEndian);
    return new Uint8Array(view.buffer);
}

const schedule = new Int32Array(64);
function sha256(view: DataView) {
    const state = Int32Array.from(start256);
    for (let offset = 0; offset < view.byteLength; offset += 64) {
        for (let index = 0; index < 64; index++) {
            if (index < 16) {
                schedule[index] = view.getInt32(offset + index * 4);
                continue;
            }
            const [before, last] = [schedule[index - 15], schedule[index - 2]];
            schedule[index] =
                schedule[index - 16] +
                (rotateRight(before, 7) ^ rotateRight(before, 18) ^ (before >>> 3)) +
                schedule[index - 7] +
                (rotateRight(last, 17) ^ rotateRight(last, 19) ^ (last >>> 10));
        }
        let [a, b, c, d, e, f, g, h] = state;
        for (let index = 0; index < 64; index++) {
            const first =
                h +
                (rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25)) +
                ((e & f) ^ (~e & g)) +
                keys256[index] +
                schedule[index];
            const second =
                (rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22)) + ((a & b) ^ (a & c) ^ (b & c));
            h = g;
            g = f;
            f = e;
            e = (d + first) | 0;
            d = c;
            c = b;
            b = a;
            a = (first + second) | 0;
        }
        [a, b, c, d, e, f, g, h].forEach((value, index) => (state[index] += value));
    }
    return join(state);
}
function sha512(view: DataView) {
    const mask = (1n << 64n) - 1n;
    keys512 ??= primes(80).map(prime => rootBits(prime, 3n, 64n));
    const turn = (value: bigint, count: bigint) => ((value >> count) | (value << (64n - count))) & mask;
    const state = primes(8).map(prime => rootBits(prime, 2n, 64n));
    for (let offset = 0; offset < view.byteLength; offset += 128) {
        const words = Array.from({length: 16}, (_, index) => view.getBigUint64(offset + index * 8));
        for (let index = 16; index < 80; index++) {
            const [before, last] = [words[index - 15], words[index - 2]];
            words.push(
                (words[index - 16] +
                    (turn(before, 1n) ^ turn(before, 8n) ^ (before >> 7n)) +
                    words[index - 7] +
                    (turn(last, 19n) ^ turn(last, 61n) ^ (last >> 6n))) &
                    mask,
            );
        }
        let [a, b, c, d, e, f, g, h] = state;
        for (let index = 0; index < 80; index++) {
            const first =
                h +
                (turn(e, 14n) ^ turn(e, 18n) ^ turn(e, 41n)) +
                ((e & f) ^ (~e & mask & g)) +
                keys512[index] +
                words[index];
            const second = (turn(a, 28n) ^ turn(a, 34n) ^ turn(a, 39n)) + ((a & b) ^ (a & c) ^ (b & c));
            [h, g, f, e, d, c, b, a] = [g, f, e, (d + first) & mask, c, b, a, (first + second) & mask];
        }
        [a, b, c, d, e, f, g, h].forEach((value, index) => (state[index] = (state[index] + value) & mask));
    }
    const result = new DataView(new ArrayBuffer(64));
    state.forEach((value, index) => result.setBigUint64(index * 8, value));
    return new Uint8Array(result.buffer);
}
function sha1(view: DataView) {
    const state = Int32Array.of(0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0);
    const words = new Int32Array(80);
    for (let offset = 0; offset < view.byteLength; offset += 64) {
        for (let index = 0; index < 80; index++) {
            words[index] =
                index < 16
                    ? view.getInt32(offset + index * 4)
                    : rotateLeft(words[index - 3] ^ words[index - 8] ^ words[index - 14] ^ words[index - 16], 1);
        }
        let [a, b, c, d, e] = state;
        for (let index = 0; index < 80; index++) {
            const part =
                index < 20
                    ? ((b & c) | (~b & d)) + 0x5a827999
                    : index < 40
                      ? (b ^ c ^ d) + 0x6ed9eba1
                      : index < 60
                        ? ((b & c) | (b & d) | (c & d)) + 0x8f1bbcdc
                        : (b ^ c ^ d) + 0xca62c1d6;
            [e, d, c, b, a] = [d, c, rotateLeft(b, 30), a, (rotateLeft(a, 5) + part + e + words[index]) | 0];
        }
        [a, b, c, d, e].forEach((value, index) => (state[index] += value));
    }
    return join(state);
}
function md5(view: DataView) {
    const state = Int32Array.of(0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476);
    for (let offset = 0; offset < view.byteLength; offset += 64) {
        let [a, b, c, d] = state;
        for (let index = 0; index < 64; index++) {
            const round = index >> 4;
            const mix = [(b & c) | (~b & d), (d & b) | (~d & c), b ^ c ^ d, c ^ (b | ~d)][round];
            const word = [index, 5 * index + 1, 3 * index + 5, 7 * index][round] % 16;
            const sum = (a + mix + keysMd5[index] + view.getInt32(offset + word * 4, true)) | 0;
            [a, d, c, b] = [d, c, b, (b + rotateLeft(sum, shiftsMd5[round * 4 + (index % 4)])) | 0];
        }
        [a, b, c, d].forEach((value, index) => (state[index] += value));
    }
    return join(state, true);
}

const digests = {sha256, sha512, sha1, md5};
export const digest = (name: DigestName, bytes: Uint8Array): Uint8Array => digests[name](pad(bytes, name));

function concat(...parts: Uint8Array[]) {
    const result = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
    let offset = 0;
    for (const part of parts) {
        result.set(part, offset);
        offset += part.length;
    }
    return result;
}
export function hmac(name: DigestName, key: Uint8Array, bytes: Uint8Array): Uint8Array {
    const block = new Uint8Array(blockSizes[name]);
    block.set(key.length > block.length ? digest(name, key) : key);
    const inner = digest(
        name,
        concat(
            block.map(byte => byte ^ 0x36),
            bytes,
        ),
    );
    return digest(
        name,
        concat(
            block.map(byte => byte ^ 0x5c),
            inner,
        ),
    );
}
export function pbkdf2(name: DigestName, password: Uint8Array, salt: Uint8Array, iterations: number, length: number) {
    const blocks: Uint8Array[] = [];
    for (let index = 1, size = 0; size < length; index++) {
        let last = hmac(name, password, concat(salt, Uint8Array.of(index >>> 24, index >>> 16, index >>> 8, index)));
        const block = Uint8Array.from(last);
        for (let turn = 1; turn < iterations; turn++) {
            last = hmac(name, password, last);
            for (let place = 0; place < block.length; place++) block[place] ^= last[place];
        }
        blocks.push(block);
        size += block.length;
    }
    return concat(...blocks).slice(0, length);
}

function salsa(block: Int32Array) {
    const x = Int32Array.from(block);
    const mix = (to: number, left: number, right: number, count: number) => {
        x[to] ^= rotateLeft((x[left] + x[right]) | 0, count);
    };
    const quarter = (a: number, b: number, c: number, d: number) => {
        mix(b, a, d, 7);
        mix(c, b, a, 9);
        mix(d, c, b, 13);
        mix(a, d, c, 18);
    };
    for (let round = 0; round < 4; round++) {
        quarter(0, 4, 8, 12);
        quarter(5, 9, 13, 1);
        quarter(10, 14, 2, 6);
        quarter(15, 3, 7, 11);
        quarter(0, 1, 2, 3);
        quarter(5, 6, 7, 4);
        quarter(10, 11, 8, 9);
        quarter(15, 12, 13, 14);
    }
    for (let index = 0; index < 16; index++) block[index] += x[index];
}
/** A slow hash on purpose: it takes much memory, so passwords are expensive to guess. */
export function scrypt(
    password: Uint8Array,
    salt: Uint8Array,
    length: number,
    cost: number,
    blockSize: number,
    parallel: number,
) {
    const size = 32 * blockSize;
    const start = pbkdf2('sha256', password, salt, 1, parallel * size * 4);
    const memory = new Int32Array(cost * size);
    const block = new Int32Array(16);
    const mixed = new Int32Array(size);
    const mix = (words: Int32Array) => {
        block.set(words.subarray(size - 16));
        for (let index = 0; index < size / 16; index++) {
            for (let word = 0; word < 16; word++) block[word] ^= words[index * 16 + word];
            salsa(block);
            mixed.set(block, ((index >> 1) + (index % 2) * blockSize) * 16);
        }
        words.set(mixed);
    };
    for (let part = 0; part < parallel; part++) {
        const view = new DataView(start.buffer, part * size * 4, size * 4);
        const words = Int32Array.from({length: size}, (_, index) => view.getInt32(index * 4, true));
        for (let index = 0; index < cost; index++) {
            memory.set(words, index * size);
            mix(words);
        }
        for (let turn = 0; turn < cost; turn++) {
            const place = (words[size - 16] & (cost - 1)) * size;
            for (let index = 0; index < size; index++) words[index] ^= memory[place + index];
            mix(words);
        }
        words.forEach((word, index) => view.setInt32(index * 4, word, true));
    }
    return pbkdf2('sha256', password, start, 1, length);
}
