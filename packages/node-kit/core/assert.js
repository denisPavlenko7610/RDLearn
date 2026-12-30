import {host} from './host.js';
import {isDeepStrictEqual} from './util.js';

const inspect = value => host.show(value, 1);

export class AssertionError extends Error {
    constructor({message, actual, expected, operator}) {
        super(message);
        this.name = 'AssertionError';
        this.code = 'ERR_ASSERTION';
        this.generatedMessage = false;
        Object.assign(this, {actual, expected, operator});
    }
}

const isObject = value => typeof value === 'object' && value !== null;
/** Every item has a line of its own, so a difference is seen at once. */
function lines(value) {
    const isList = Array.isArray(value);
    const isPlain = isList || (isObject(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value)));
    if (!isPlain || !Object.keys(value).length) return inspect(value).split('\n');
    const items = Object.entries(value).map(([key, item]) => {
        const [first, ...rest] = lines(item);
        return [isList ? first : `${/^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(key) ? key : inspect(key)}: ${first}`, ...rest];
    });
    const inner = items.flatMap((item, index) => {
        if (index < items.length - 1) item[item.length - 1] += ',';
        return item.map(line => '  ' + line);
    });
    return [
        `${Object.getPrototypeOf(value) === null ? '[Object: null prototype] ' : ''}${isList ? '[' : '{'}`,
        ...inner,
        isList ? ']' : '}',
    ];
}
/** Marks the lines that only one of the values has. */
function compare(actual, expected) {
    const [left, right] = [lines(actual), lines(expected)];
    const table = Array.from({length: left.length + 1}, () => new Array(right.length + 1).fill(0));
    const isSame = (row, column) => left[row].replace(/,$/, '') === right[column].replace(/,$/, '');
    for (let row = left.length - 1; row >= 0; row--) {
        for (let column = right.length - 1; column >= 0; column--) {
            table[row][column] = isSame(row, column)
                ? table[row + 1][column + 1] + 1
                : Math.max(table[row + 1][column], table[row][column + 1]);
        }
    }
    const result = [];
    let [row, column] = [0, 0];
    while (row < left.length || column < right.length) {
        if (row < left.length && column < right.length && isSame(row, column))
            result.push('  ' + right[(row++, column++)]);
        else if (row < left.length && (column >= right.length || table[row + 1][column] >= table[row][column + 1]))
            result.push('+ ' + left[row++]);
        else result.push('- ' + right[column++]);
    }
    return result.join('\n');
}
function fail(message, actual, expected, operator, text) {
    if (message instanceof Error) throw message;
    const isShown = operator.endsWith('trictEqual') && message !== undefined && text.includes(' !== ');
    throw new AssertionError({
        message: isShown ? `${message}\n\n${text.split('\n\n')[1]}` : (message ?? text),
        actual,
        expected,
        operator,
    });
}
function explain(title, actual, expected) {
    if (!isObject(actual) && !isObject(expected) && `${inspect(actual)}${inspect(expected)}`.length < 60) {
        return `${title}\n\n${inspect(actual)} !== ${inspect(expected)}\n`;
    }
    return `${title}\n+ actual - expected\n\n${compare(actual, expected)}\n`;
}

export function assert(value, message) {
    if (!value) fail(message, value, true, '==', 'The expression evaluated to a falsy value:\n\n  assert(…)\n');
}
const fits = (error, expected) => {
    if (expected === undefined) return true;
    if (expected instanceof RegExp) return expected.test(String(error));
    if (typeof expected === 'function')
        return expected.prototype !== undefined && error instanceof expected
            ? true
            : Error.isPrototypeOf(expected)
              ? false
              : expected(error) === true;
    return Object.entries(expected).every(([name, value]) =>
        value instanceof RegExp && typeof error[name] === 'string'
            ? value.test(error[name])
            : isDeepStrictEqual(error[name], value),
    );
};
function checkError(error, expected, message, operator) {
    if (fits(error, expected)) return;
    if (typeof expected === 'function') throw error;
    if (expected instanceof RegExp)
        fail(
            message,
            error,
            expected,
            operator,
            `The input did not match the regular expression ${expected}. Input:\n\n${inspect(String(error))}\n`,
        );
    fail(
        message,
        error,
        expected,
        operator,
        explain(
            'Expected values to be strictly deep-equal:',
            Object.fromEntries(Object.keys(expected).map(name => [name, error[name]])),
            expected,
        ),
    );
}
const textOf = (expected, message) => (typeof expected === 'string' ? [undefined, expected] : [expected, message]);

const strictEqual = (actual, expected, message) =>
    Object.is(actual, expected) ||
    fail(
        message,
        actual,
        expected,
        'strictEqual',
        explain(
            isObject(actual) && isDeepStrictEqual(actual, expected)
                ? 'Values have same structure but are not reference-equal:'
                : 'Expected values to be strictly equal:',
            actual,
            expected,
        ),
    );
const deepStrictEqual = (actual, expected, message) =>
    isDeepStrictEqual(actual, expected) ||
    fail(
        message,
        actual,
        expected,
        'deepStrictEqual',
        explain('Expected values to be strictly deep-equal:', actual, expected),
    );

Object.assign(assert, {
    AssertionError,
    ok: assert,
    strictEqual: (...values) => void strictEqual(...values),
    deepStrictEqual: (...values) => void deepStrictEqual(...values),
    notStrictEqual(actual, expected, message) {
        if (Object.is(actual, expected))
            fail(
                message,
                actual,
                expected,
                'notStrictEqual',
                `Expected "actual" to be strictly unequal to: ${inspect(expected)}`,
            );
    },
    notDeepStrictEqual(actual, expected, message) {
        if (isDeepStrictEqual(actual, expected))
            fail(
                message,
                actual,
                expected,
                'notDeepStrictEqual',
                `Expected "actual" not to be strictly deep-equal to: ${inspect(expected)}`,
            );
    },
    match(text, pattern, message) {
        if (!pattern.test(text))
            fail(
                message,
                text,
                pattern,
                'match',
                `The input did not match the regular expression ${pattern}. Input:\n\n${inspect(text)}\n`,
            );
    },
    doesNotMatch(text, pattern, message) {
        if (pattern.test(text))
            fail(
                message,
                text,
                pattern,
                'doesNotMatch',
                `The input was expected to not match the regular expression ${pattern}. Input:\n\n${inspect(text)}\n`,
            );
    },
    fail: (message = 'Failed') => fail(message, undefined, undefined, 'fail'),
    throws(action, ...rest) {
        const [expected, message] = textOf(...rest);
        try {
            action();
        } catch (error) {
            return checkError(error, expected, message, 'throws');
        }
        fail(
            message && `Missing expected exception: ${message}`,
            undefined,
            expected,
            'throws',
            `Missing expected exception${expected?.name ? ` (${expected.name})` : ''}.`,
        );
    },
    doesNotThrow(action) {
        action();
    },
    async rejects(action, ...rest) {
        const [expected, message] = textOf(...rest);
        try {
            await (typeof action === 'function' ? action() : action);
        } catch (error) {
            return checkError(error, expected, message, 'rejects');
        }
        fail(
            message && `Missing expected rejection: ${message}`,
            undefined,
            expected,
            'rejects',
            `Missing expected rejection${expected?.name ? ` (${expected.name})` : ''}.`,
        );
    },
    async doesNotReject(action) {
        await (typeof action === 'function' ? action() : action);
    },
    ifError(value) {
        if (value !== null && value !== undefined) throw value;
    },
});
assert.strict = assert;
/** The old functions compare loosely; the lessons and `node:assert/strict` use the strict ones. */
export const strict = Object.assign((...values) => assert(...values), assert, {
    equal: assert.strictEqual,
    deepEqual: assert.deepStrictEqual,
    notEqual: assert.notStrictEqual,
    notDeepEqual: assert.notDeepStrictEqual,
});
strict.strict = strict;
Object.assign(assert, {
    // oxlint-disable-next-line eqeqeq
    equal: (actual, expected, message) => void (actual == expected || strictEqual(actual, expected, message)),
    notEqual: assert.notStrictEqual,
    deepEqual: assert.deepStrictEqual,
    notDeepEqual: assert.notDeepStrictEqual,
});
