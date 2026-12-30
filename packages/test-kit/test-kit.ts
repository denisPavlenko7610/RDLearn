/**
 * The part of Vitest 5 that the lessons use: tests, matchers, `vi.fn` and fake timers. It is a script whose value is a
 * function, because it runs in two places: inside QuickJS and on the live page of a framework.
 */
export const testKitNames = [
    'describe',
    'test',
    'it',
    'expect',
    'vi',
    'beforeEach',
    'afterEach',
    'beforeAll',
    'afterAll',
] as const;

export const testKit = String.raw`(function (report) {
    const real = {
        setTimeout: globalThis.setTimeout,
        clearTimeout: globalThis.clearTimeout,
        setInterval: globalThis.setInterval,
        clearInterval: globalThis.clearInterval,
        Date,
    };

    function show(value, seen = []) {
        if (typeof value === 'string') return "'" + value + "'";
        if (typeof value === 'function') return value.mock ? '[MockFunction]' : '[Function ' + (value.name || 'anonymous') + ']';
        if (typeof value !== 'object' || value === null) return Object.is(value, -0) ? '-0' : String(value);
        if (value instanceof Error) return value.name + ': ' + value.message;
        if (value instanceof real.Date) return value.toISOString();
        if (typeof Element === 'function' && value instanceof Element) return '<' + value.tagName.toLowerCase() + '>';
        if (seen.includes(value)) return '[Circular]';
        const inside = item => show(item, [...seen, value]);
        if (value.asymmetric) return value.asymmetric;
        if (Array.isArray(value)) return value.length ? '[ ' + value.map(inside).join(', ') + ' ]' : '[]';
        if (value instanceof Set) return 'Set{' + [...value].map(inside).join(', ') + '}';
        if (value instanceof Map) return 'Map{' + [...value].map(([key, item]) => inside(key) + ' => ' + inside(item)).join(', ') + '}';
        const keys = Object.keys(value);
        return keys.length ? '{ ' + keys.map(key => key + ': ' + inside(value[key])).join(', ') + ' }' : '{}';
    }

    /** A strict comparison also tells a missing key from an undefined one. */
    function same(left, right, strict = false) {
        if (right?.matches && right.asymmetric) return right.matches(left);
        if (Object.is(left, right)) return true;
        if (typeof left !== 'object' || typeof right !== 'object' || left === null || right === null) return false;
        if (Object.getPrototypeOf(left) !== Object.getPrototypeOf(right) && (strict || Array.isArray(left) !== Array.isArray(right))) return false;
        if (left instanceof real.Date && right instanceof real.Date) return left.getTime() === right.getTime();
        if (left instanceof Error && right instanceof Error) return left.message === right.message;
        if (left instanceof Set || left instanceof Map) {
            return right.size === left.size && same([...left], [...right], strict);
        }
        const keys = value => Object.keys(value).filter(key => strict || value[key] !== undefined);
        const names = keys(left);
        return names.length === keys(right).length && names.every(name => name in right && same(left[name], right[name], strict));
    }

    class AssertionError extends Error {
        name = 'AssertionError';
    }

    const textOf = element => (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
    const hasText = (text, wanted) => wanted instanceof RegExp ? wanted.test(text) : text.includes(wanted);
    const isShown = element => {
        for (let node = element; node; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
        }
        return element.isConnected;
    };
    const needMock = value => {
        if (!value?.mock) throw new TypeError(show(value) + ' is not a spy');
        return value.mock.calls;
    };

    /** Every matcher tells whether it holds and how the message goes on after "expected X". */
    const matchers = {
        toBe: (value, wanted) => [Object.is(value, wanted), 'to be ' + show(wanted)],
        toEqual: (value, wanted) => [same(value, wanted), 'to deeply equal ' + show(wanted)],
        toStrictEqual: (value, wanted) => [same(value, wanted, true), 'to strictly equal ' + show(wanted)],
        toBeTruthy: value => [Boolean(value), 'to be truthy'],
        toBeFalsy: value => [!value, 'to be falsy'],
        toBeNull: value => [value === null, 'to be null'],
        toBeUndefined: value => [value === undefined, 'to be undefined'],
        toBeDefined: value => [value !== undefined, 'to be defined'],
        toBeNaN: value => [Number.isNaN(value), 'to be NaN'],
        toBeGreaterThan: (value, wanted) => [value > wanted, 'to be greater than ' + show(wanted)],
        toBeGreaterThanOrEqual: (value, wanted) => [value >= wanted, 'to be greater than or equal to ' + show(wanted)],
        toBeLessThan: (value, wanted) => [value < wanted, 'to be less than ' + show(wanted)],
        toBeLessThanOrEqual: (value, wanted) => [value <= wanted, 'to be less than or equal to ' + show(wanted)],
        toBeCloseTo: (value, wanted, digits = 2) => [
            Math.abs(value - wanted) < 10 ** -digits / 2,
            'to be close to ' + show(wanted),
        ],
        toBeInstanceOf: (value, wanted) => [value instanceof wanted, 'to be an instance of ' + wanted.name],
        toContain: (value, wanted) => [[...value].includes(wanted) || (typeof value === 'string' && value.includes(wanted)), 'to include ' + show(wanted)],
        toContainEqual: (value, wanted) => [[...value].some(item => same(item, wanted)), 'to deep equally contain ' + show(wanted)],
        toHaveLength: (value, wanted) => [value?.length === wanted, 'to have a length of ' + wanted + ' but got ' + value?.length],
        toHaveProperty: (value, path, ...rest) => {
            const found = String(path).split('.').reduce((item, key) => item?.[key], value);
            return [rest.length ? same(found, rest[0]) : found !== undefined, 'to have property ' + show(path)];
        },
        toMatch: (value, wanted) => [hasText(value, wanted), 'to match ' + (wanted instanceof RegExp ? wanted : show(wanted))],
        toMatchObject: (value, wanted) => {
            const holds = (item, part) => typeof part === 'object' && part !== null && !part.asymmetric && !Array.isArray(part)
                ? typeof item === 'object' && item !== null && Object.keys(part).every(key => holds(item[key], part[key]))
                : same(item, part);
            return [holds(value, wanted), 'to match object ' + show(wanted)];
        },
        toThrow: (value, wanted) => {
            let error;
            let thrown = value?.rejected === true;
            if (thrown) error = value.reason;
            else {
                if (typeof value !== 'function') throw new TypeError('expect(...).toThrow() needs a function, got ' + show(value));
                try {
                    value();
                } catch (caught) {
                    thrown = true;
                    error = caught;
                }
            }
            const message = error?.message ?? String(error);
            if (!thrown) return [false, 'to throw an error'];
            if (wanted === undefined) return [true, 'to throw an error'];
            if (typeof wanted === 'function') return [error instanceof wanted, 'to throw ' + wanted.name + ' but got ' + show(error)];
            return [hasText(message, wanted), 'to throw error including ' + (wanted instanceof RegExp ? wanted : show(wanted)) + ' but got ' + show(message)];
        },
        toHaveBeenCalled: value => [needMock(value).length > 0, 'to be called at least once'],
        toHaveBeenCalledTimes: (value, wanted) => [
            needMock(value).length === wanted,
            'to be called ' + wanted + ' times, but got ' + value.mock.calls.length + ' times',
        ],
        toHaveBeenCalledWith: (value, ...args) => [
            needMock(value).some(call => same(call, args)),
            'to be called with arguments: ' + show(args) + ', got ' + (value.mock.calls.length ? value.mock.calls.map(call => show(call)).join(', ') : 'no calls'),
        ],
        toHaveBeenLastCalledWith: (value, ...args) => [same(needMock(value).at(-1), args), 'to be last called with arguments: ' + show(args)],
        toBeInTheDocument: value => [Boolean(value?.isConnected), 'to be in the document'],
        toBeVisible: value => [isShown(value), 'to be visible'],
        toBeDisabled: value => [value.disabled === true, 'to be disabled'],
        toBeEnabled: value => [value.disabled !== true, 'to be enabled'],
        toBeChecked: value => [value.checked === true, 'to be checked'],
        toHaveValue: (value, wanted) => [
            (value.type === 'number' ? value.valueAsNumber : value.value) === wanted,
            'to have value ' + show(wanted) + ' but got ' + show(value.value),
        ],
        toHaveTextContent: (value, wanted) => [
            wanted instanceof RegExp ? wanted.test(textOf(value)) : textOf(value) === wanted,
            'to have text content ' + (wanted instanceof RegExp ? wanted : show(wanted)) + ' but got ' + show(textOf(value)),
        ],
        toHaveAttribute: (value, name, ...rest) => [
            value.hasAttribute(name) && (!rest.length || value.getAttribute(name) === rest[0]),
            'to have attribute ' + name + (rest.length ? '=' + show(rest[0]) : ''),
        ],
        toHaveFocus: value => [value.ownerDocument.activeElement === value, 'to have focus'],
    };

    /** Promises of assertions that nobody waited for: Vitest 5 fails such a test. */
    let pending = [];

    function assertOn(value, isNot, name, args) {
        const [holds, rest] = matchers[name](value, ...args);
        if (holds === isNot) {
            const subject = typeof value === 'function' && name === 'toThrow' ? 'function' : value?.rejected ? 'promise' : show(value);
            throw new AssertionError('expected ' + subject + (isNot ? ' not ' : ' ') + rest);
        }
    }

    function expectation(value, isNot = false, settle) {
        const api = {};
        for (const name of Object.keys(matchers)) {
            api[name] = (...args) => {
                if (!settle) return assertOn(value, isNot, name, args);
                const entry = {awaited: false};
                const done = settle(value).then(settled => assertOn(settled, isNot, name, args));
                pending.push(entry);
                done.catch(() => {});
                return {
                    then(good, bad) {
                        entry.awaited = true;
                        return done.then(good, bad);
                    },
                };
            };
        }
        return api;
    }

    function expect(value) {
        const api = expectation(value);
        api.not = expectation(value, true);
        const resolves = async promise => typeof promise === 'function' ? promise() : promise;
        const rejects = async promise => {
            let result;
            try {
                result = await (typeof promise === 'function' ? promise() : promise);
            } catch (reason) {
                return {rejected: true, reason};
            }
            throw new AssertionError('promise resolved ' + show(result) + ' instead of rejecting');
        };
        api.resolves = expectation(value, false, resolves);
        api.resolves.not = expectation(value, true, resolves);
        api.rejects = expectation(value, false, rejects);
        return api;
    }
    const asymmetric = (name, matches) => ({asymmetric: name, matches});
    expect.any = type => asymmetric('Any<' + type.name + '>', value =>
        value instanceof type || typeof value === type.name.toLowerCase());
    expect.anything = () => asymmetric('Anything', value => value !== null && value !== undefined);
    expect.stringContaining = part => asymmetric('StringContaining ' + show(part), value => String(value).includes(part));
    expect.objectContaining = part => asymmetric('ObjectContaining ' + show(part), value =>
        Object.keys(part).every(key => same(value?.[key], part[key])));
    expect.arrayContaining = part => asymmetric('ArrayContaining ' + show(part), value =>
        part.every(item => value?.some(other => same(other, item))));

    const spies = new Set();
    function fn(first) {
        let action = first;
        let once = [];
        const mock = {calls: [], results: []};
        const spy = function (...args) {
            mock.calls.push(args);
            const run = once.length ? once.shift() : action;
            const result = run ? run.apply(this, args) : undefined;
            mock.results.push({type: 'return', value: result});
            return result;
        };
        const chain = change => (...args) => {
            change(...args);
            return spy;
        };
        Object.assign(spy, {
            mock,
            mockImplementation: chain(next => { action = next; }),
            mockImplementationOnce: chain(next => { once.push(next); }),
            mockReturnValue: chain(value => { action = () => value; }),
            mockReturnValueOnce: chain(value => { once.push(() => value); }),
            mockResolvedValue: chain(value => { action = async () => value; }),
            mockResolvedValueOnce: chain(value => { once.push(async () => value); }),
            mockRejectedValue: chain(error => { action = async () => { throw error; }; }),
            mockRejectedValueOnce: chain(error => { once.push(async () => { throw error; }); }),
            mockClear: chain(() => { mock.calls = []; mock.results = []; }),
            mockReset: chain(() => { mock.calls = []; mock.results = []; once = []; action = first; }),
            mockRestore: chain(() => {}),
        });
        spies.add(spy);
        return spy;
    }

    let clock;
    function useFakeTimers() {
        let now = real.Date.now();
        let last = 0;
        const timers = new Map();
        const add = repeats => (action, delay = 0, ...args) => {
            timers.set(++last, {id: last, action, args, wait: Math.max(repeats ? 1 : 0, delay), due: now + Math.max(0, delay), repeats});
            return last;
        };
        const next = limit => [...timers.values()].filter(timer => timer.due <= limit).sort((a, b) => a.due - b.due || a.id - b.id)[0];
        const fire = timer => {
            now = Math.max(now, timer.due);
            if (timer.repeats) timer.due += timer.wait;
            else timers.delete(timer.id);
            timer.action(...timer.args);
        };
        clock = {
            advance(ms) {
                const end = now + ms;
                for (let timer = next(end); timer; timer = next(end)) fire(timer);
                now = end;
            },
            async advanceAsync(ms) {
                const end = now + ms;
                await rest();
                for (let timer = next(end); timer; timer = next(end)) {
                    fire(timer);
                    await rest();
                }
                now = end;
                await rest();
            },
            runAll() {
                for (let count = 0, timer = next(Infinity); timer; timer = next(Infinity)) {
                    if (++count > 10_000) throw new Error('Aborting after running 10000 timers, assuming an infinite loop!');
                    fire(timer);
                }
            },
            count: () => timers.size,
            set(value) { now = new real.Date(value).getTime(); },
        };
        globalThis.setTimeout = add(false);
        globalThis.setInterval = add(true);
        globalThis.clearTimeout = globalThis.clearInterval = id => { timers.delete(id); };
        globalThis.Date = class extends real.Date {
            constructor(...args) {
                super(...(args.length ? args : [now]));
            }
            static now() {
                return now;
            }
        };
        return vi;
    }
    /** Lets promises that are already settled go on. */
    const rest = async () => { for (let i = 0; i < 10; i++) await null; };
    function useRealTimers() {
        clock = undefined;
        Object.assign(globalThis, real);
        return vi;
    }
    const needClock = () => {
        if (!clock) throw new Error('Timers are not mocked. Call "vi.useFakeTimers()" first.');
        return clock;
    };

    const stubs = new Map();
    const vi = {
        fn,
        spyOn(object, name) {
            const original = object[name];
            const spy = fn(original);
            spy.mockRestore = () => { object[name] = original; return spy; };
            object[name] = spy;
            return spy;
        },
        useFakeTimers,
        useRealTimers,
        setSystemTime: value => { needClock().set(value); return vi; },
        advanceTimersByTime: ms => { needClock().advance(ms); return vi; },
        advanceTimersByTimeAsync: async ms => { await needClock().advanceAsync(ms); return vi; },
        runAllTimers: () => { needClock().runAll(); return vi; },
        getTimerCount: () => needClock().count(),
        clearAllMocks: () => { for (const spy of spies) spy.mockClear(); return vi; },
        resetAllMocks: () => { for (const spy of spies) spy.mockReset(); return vi; },
        restoreAllMocks: () => { for (const spy of spies) spy.mockRestore(); return vi; },
        stubGlobal(name, value) {
            if (!stubs.has(name)) stubs.set(name, [name in globalThis, globalThis[name]]);
            globalThis[name] = value;
            return vi;
        },
        unstubAllGlobals() {
            for (const [name, [existed, value]] of stubs) {
                if (existed) globalThis[name] = value;
                else delete globalThis[name];
            }
            stubs.clear();
            return vi;
        },
        async waitFor(action, {timeout = 1000, interval = 50} = {}) {
            for (let left = timeout; ; left -= interval) {
                try {
                    return await action();
                } catch (error) {
                    if (left <= 0) throw error;
                }
                if (clock) await clock.advanceAsync(interval);
                else await new Promise(resolve => real.setTimeout.call(globalThis, resolve, interval));
            }
        },
    };

    const createGroup = (name, parent) =>
        ({name, parent, items: [], beforeEach: [], afterEach: [], beforeAll: [], afterAll: []});
    const root = createGroup('', undefined);
    let group = root;
    let planned = false;
    let running = false;

    function plan() {
        if (planned) return;
        planned = true;
        real.setTimeout.call(globalThis, start, 0);
    }
    function addTest(mode) {
        return (name, action, options) => {
            if (running) throw new Error('Calling the test function inside another test function is not allowed.');
            const body = typeof action === 'function' ? action : options;
            group.items.push({name: String(name), body, mode});
            plan();
        };
    }
    /** "adds %i and %i" takes values in order, "$name" takes a field. */
    function fill(name, row, index) {
        const values = Array.isArray(row) ? [...row] : [row];
        return name
            .replace(/%[sdifjo#]/g, mark => mark === '%#' ? index : mark === '%s' ? String(values.shift()) : mark === '%j' || mark === '%o' ? show(values.shift()) : String(values.shift()))
            .replace(/\$(\w+)/g, (mark, key) => row && typeof row === 'object' && key in row ? (typeof row[key] === 'string' ? row[key] : show(row[key])) : mark);
    }
    const withRows = add => rows => (name, action) =>
        rows.forEach((row, index) => add(fill(name, row, index), () => Array.isArray(row) ? action(...row) : action(row)));
    const test = addTest('run');
    test.only = addTest('only');
    test.skip = addTest('skip');
    test.todo = name => addTest('skip')(name, () => {});
    test.each = withRows(test);
    function describe(name, action) {
        const outer = group;
        group = createGroup(String(name), outer);
        outer.items.push(group);
        try {
            action();
        } finally {
            group = outer;
        }
    }
    describe.each = withRows(describe);
    const hook = kind => action => {
        group[kind].push(action);
        plan();
    };

    const lineage = item => item ? [...lineage(item.parent), item] : [];
    async function runTest({name, body}, owner) {
        const groups = lineage(owner);
        pending = [];
        vi.clearAllMocks();
        let failure;
        const attempt = async action => {
            try {
                await action();
            } catch (error) {
                failure ??= {error};
            }
        };
        for (const {beforeEach} of groups) for (const action of beforeEach) if (!failure) await attempt(action);
        if (!failure) await attempt(body);
        if (!failure && pending.some(entry => !entry.awaited)) {
            failure = {error: new Error('Promise returned by an assertion was not awaited. Add "await" before expect(...).')};
        }
        for (const {afterEach} of [...groups].reverse()) for (const action of [...afterEach].reverse()) await attempt(action);
        const path = [...groups.map(item => item.name), name].filter(Boolean).join(' > ');
        const error = failure?.error;
        report({name: path, status: failure ? 'failed' : 'passed', message: failure && (error instanceof Error ? error.name + ': ' + error.message : 'Error: ' + show(error))});
    }
    const hasOnly = item => item.items ? item.items.some(hasOnly) : item.mode === 'only';
    async function runGroup(item, onlyMarked) {
        for (const action of item.beforeAll) await action();
        for (const child of item.items) {
            if (child.items) await runGroup(child, onlyMarked);
            else if (child.mode === 'skip' || (onlyMarked && child.mode !== 'only')) {
                report({name: [...lineage(item).map(one => one.name), child.name].filter(Boolean).join(' > '), status: 'skipped'});
            } else await runTest(child, item);
        }
        for (const action of item.afterAll) await action();
    }
    async function start() {
        running = true;
        await runGroup(root, hasOnly(root));
        report(null);
    }

    return {describe, test, it: test, expect, vi, beforeEach: hook('beforeEach'), afterEach: hook('afterEach'), beforeAll: hook('beforeAll'), afterAll: hook('afterAll')};
})`;
