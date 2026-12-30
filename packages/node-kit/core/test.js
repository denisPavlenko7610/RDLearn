import {host} from './host.js';

/** `node:test`: a tree of tests that runs after the file is read. */
const root = {name: '', tests: [], hooks: {before: [], after: [], beforeEach: [], afterEach: []}, depth: -1};
const totals = {tests: 0, suites: 0, pass: 0, fail: 0, skipped: 0, todo: 0};
const failures = [];
let current = root;
let isPlanned = false;

class MockTracker {
    #restores = [];
    timers = new MockTimers();
    fn(original = () => undefined, implementation = original) {
        const context = {
            calls: [],
            next: new Map(),
            implementation,
            callCount: () => context.calls.length,
            resetCalls: () => (context.calls = []),
            mockImplementation: action => (context.implementation = action),
            mockImplementationOnce: (action, call = context.calls.length) => context.next.set(call, action),
            restore: () => (context.implementation = original),
        };
        const mock = function (...values) {
            const call = {arguments: values, this: this, result: undefined, error: undefined};
            const action = context.next.get(context.calls.length) ?? context.implementation;
            context.calls.push(call);
            try {
                return (call.result = action.apply(this, values));
            } catch (error) {
                call.error = error;
                throw error;
            }
        };
        Object.defineProperty(mock, 'name', {value: original.name});
        return Object.defineProperty(mock, 'mock', {value: context});
    }
    method(target, name, implementation) {
        const original = target[name];
        const isOwn = Object.hasOwn(target, name);
        const mock = this.fn((...values) => original.apply(target, values), implementation);
        target[name] = mock;
        const restore = () => {
            if (isOwn) target[name] = original;
            else delete target[name];
        };
        mock.mock.restore = restore;
        this.#restores.push(restore);
        return mock;
    }
    restoreAll() {
        for (const restore of this.#restores.splice(0).reverse()) restore();
        this.timers.reset();
    }
    reset() {
        this.restoreAll();
    }
}

class MockTimers {
    #real;
    #queue = [];
    #now = 0;
    #count = 0;
    enable({apis = ['setTimeout', 'setInterval', 'Date'], now = 0} = {}) {
        const {setTimeout, clearTimeout, setInterval, clearInterval, Date: RealDate} = globalThis;
        this.#real = {setTimeout, clearTimeout, setInterval, clearInterval, Date: RealDate};
        this.#now = Number(now);
        const add = (action, delay, values, every) => {
            const timer = {
                id: ++this.#count,
                action,
                values,
                due: this.#now + Math.max(1, delay || 0),
                every,
                unref: () => timer,
                ref: () => timer,
            };
            this.#queue.push(timer);
            return timer;
        };
        const remove = timer => (this.#queue = this.#queue.filter(item => item !== timer));
        if (apis.includes('setTimeout'))
            Object.assign(globalThis, {
                setTimeout: (action, delay, ...values) => add(action, delay, values),
                clearTimeout: remove,
            });
        if (apis.includes('setInterval'))
            Object.assign(globalThis, {
                setInterval: (action, delay, ...values) => add(action, delay, values, Math.max(1, delay)),
                clearInterval: remove,
            });
        if (apis.includes('Date')) {
            const getNow = () => this.#now;
            globalThis.Date = class Date extends RealDate {
                constructor(...values) {
                    super(...(values.length ? values : [getNow()]));
                }
                static now = getNow;
            };
        }
    }
    tick(time = 1) {
        const end = this.#now + time;
        for (;;) {
            const [timer] = this.#queue
                .filter(({due}) => due <= end)
                .sort((left, right) => left.due - right.due || left.id - right.id);
            if (!timer) break;
            this.#now = timer.due;
            if (timer.every) timer.due += timer.every;
            else this.#queue = this.#queue.filter(item => item !== timer);
            timer.action(...timer.values);
        }
        this.#now = end;
    }
    runAll() {
        const last = Math.max(this.#now, ...this.#queue.map(({due}) => due));
        this.tick(last - this.#now);
    }
    setTime(time) {
        this.#now = time;
    }
    reset() {
        if (this.#real) Object.assign(globalThis, this.#real);
        this.#real = undefined;
        this.#queue = [];
    }
}
export const mock = new MockTracker();

function read(values) {
    const [name] = values.filter(value => typeof value === 'string');
    const [action] = values.filter(value => typeof value === 'function');
    const [options = {}] = values.filter(value => typeof value === 'object' && value !== null);
    return {name: name ?? (action?.name || '<anonymous>'), action, options};
}
/** Tests start when the code that describes them has let the event loop go. */
function plan() {
    if (isPlanned) return;
    isPlanned = true;
    host.setImmediate(run);
}

function add(kind, values, more = {}) {
    const {name, action, options} = read(values);
    const parent = current;
    const node = {
        kind,
        name,
        action,
        options: {...options, ...more},
        parent,
        depth: parent.depth + 1,
        tests: [],
        hooks: {before: [], after: [], beforeEach: [], afterEach: []},
    };
    parent.tests.push(node);
    plan();
    if (kind === 'suite' && action && !node.options.skip) {
        current = node;
        action();
        current = parent;
    }
    return new Promise(resolve => (node.done = resolve));
}
const hook = name => action => {
    current.hooks[name].push(action);
};
const chain = node => (node ? [...chain(node.parent), node] : []);

async function runTest(node) {
    const line = mark => console.log('  '.repeat(node.depth) + mark + node.name);
    if (node.options.skip || !node.action) {
        totals.tests++;
        totals.skipped++;
        console.log(
            `${'  '.repeat(node.depth)}﹣ ${node.name} # ${typeof node.options.skip === 'string' ? node.options.skip : 'SKIP'}`,
        );
        return true;
    }
    if (node.kind === 'suite') {
        totals.suites++;
        line('▶ ');
        const isGood = await runAll(node);
        line(isGood ? '✔ ' : '✖ ');
        return isGood;
    }
    totals.tests++;
    const own = new MockTracker();
    const parents = chain(node.parent);
    const children = [];
    const context = {
        name: node.name,
        mock: own,
        diagnostic: text => console.log(`${'  '.repeat(node.depth)}ℹ ${text}`),
        skip: () => {},
        after: action => node.hooks.after.push(action),
        beforeEach: action => node.hooks.beforeEach.push(action),
        afterEach: action => node.hooks.afterEach.push(action),
        test: async (...values) => {
            const {name, action, options} = read(values);
            if (!children.length) line('▶ ');
            const child = {
                kind: 'test',
                name,
                action,
                options,
                parent: node,
                depth: node.depth + 1,
                tests: [],
                hooks: {before: [], after: [], beforeEach: [], afterEach: []},
            };
            children.push(await runTest(child));
        },
    };
    let failure;
    try {
        for (const {hooks} of parents) for (const action of hooks.beforeEach) await action(context);
        await node.action(context);
        if (children.includes(false)) throw new Error(`${children.filter(isGood => !isGood).length} subtest failed`);
    } catch (error) {
        failure = {error};
    }
    for (const {hooks} of [...parents].reverse()) {
        for (const action of hooks.afterEach) await action(context);
    }
    for (const action of node.hooks.after) await action(context);
    own.restoreAll();
    totals[failure ? 'fail' : 'pass']++;
    line(failure ? '✖ ' : '✔ ');
    if (failure) failures.push({name: node.name, error: failure.error});
    return !failure;
}

async function runAll(node) {
    for (const action of node.hooks.before.splice(0)) await action();
    let isGood = true;
    const isOnly = node.tests.some(({options}) => options.only);
    for (const child of node.tests) {
        if (child.isStarted || (isOnly && !child.options.only)) continue;
        child.isStarted = true;
        if (!(await runTest(child))) isGood = false;
        child.done?.();
    }
    if (node !== root) for (const action of node.hooks.after) await action();
    return isGood;
}

async function run() {
    await runAll(root);
    isPlanned = false;
    // A test that is waited for at the top of a file lets the next one be described.
    await new Promise(resolve => host.setImmediate(resolve));
    if (isPlanned) return;
    for (const action of root.hooks.after.splice(0)) await action();
}

/** Written when the program ends. */
export function reportTests() {
    if (!totals.tests) return;
    console.log(
        ['tests', 'pass', 'fail', ...(totals.skipped ? ['skipped'] : [])]
            .map(name => `ℹ ${name} ${totals[name]}`)
            .join('\n'),
    );
    for (const {name, error} of failures) {
        const text =
            error instanceof Error
                ? `${error.name}${error.code === 'ERR_ASSERTION' ? ' [ERR_ASSERTION]' : ''}: ${error.message.trimEnd()}`
                : host.show(error, true);
        console.error(`✖ ${name}\n${text}`.replaceAll('\n', '\n  '));
    }
}

const withModes = (kind, start) =>
    Object.assign(start, {
        skip: (...values) => add(kind, values, {skip: true}),
        todo: (...values) => add(kind, values, {skip: 'TODO'}),
        only: (...values) => add(kind, values, {only: true}),
    });
export const test = withModes('test', (...values) => add('test', values));
export const it = test;
export const describe = withModes('suite', (...values) => add('suite', values));
export const before = hook('before');
export const after = hook('after');
export const beforeEach = hook('beforeEach');
export const afterEach = hook('afterEach');
Object.assign(test, {test, it, describe, suite: describe, before, after, beforeEach, afterEach, mock});
