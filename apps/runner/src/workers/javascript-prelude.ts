/**
 * The part of the JavaScript environment that lives inside QuickJS: console and timers. It is a script whose value is a
 * function, so the learner's code never sees the host functions it gets.
 */
export const javascriptPrelude = String.raw`(function (write, promiseState) {
    const maxDepth = 2;
    const maxItems = 100;
    const lineLength = 72;
    const inspect = Symbol.for('nodejs.util.inspect.custom');

    function quote(text) {
        const mark = !text.includes("'") ? "'" : !text.includes('"') ? '"' : !text.includes(${"'`'"}) ? ${"'`'"} : "'";
        const escaped = JSON.stringify(text).slice(1, -1).replaceAll('\\"', '"');
        return mark + (mark === "'" ? escaped.replaceAll("'", "\\'") : escaped) + mark;
    }

    function showFunction(value) {
        const source = Function.prototype.toString.call(value);
        if (!source.startsWith('class')) return value.name ? '[Function: ' + value.name + ']' : '[Function (anonymous)]';
        const parent = Object.getPrototypeOf(value)?.name;
        return '[class ' + (value.name || '(anonymous)') + (parent ? ' extends ' + parent : '') + ']';
    }

    function group(prefix, open, items, close, indent) {
        if (!items.length) return prefix + open + close;
        const line = items.join(', ');
        if (line.length <= lineLength && !line.includes('\n')) return prefix + open + ' ' + line + ' ' + close;
        const inner = '\n' + indent + '  ';
        return prefix + open + inner + items.join(',' + inner) + '\n' + indent + close;
    }

    function show(value, depth = 0, parents = [], indent = '') {
        if (typeof value === 'string') return depth || parents.length ? quote(value) : value;
        if (typeof value === 'bigint') return value + 'n';
        if (typeof value === 'function') return showFunction(value);
        if (Object.is(value, -0)) return '-0';
        if (typeof value !== 'object' || value === null) return String(value);
        if (parents.includes(value)) return '[Circular]';
        if (typeof value[inspect] === 'function') {
            const own = value[inspect](maxDepth - depth, {}, item => show(item, depth, [value]));
            return typeof own === 'string' ? own.replaceAll('\n', '\n' + indent) : show(own, depth, [...parents, value], indent);
        }
        if (value instanceof Error) {
            const text = value.name + ': ' + value.message;
            return parents.length ? '[' + text + ']' : text;
        }
        if (value instanceof RegExp) return String(value);
        if (value instanceof Date) return Number.isNaN(value.getTime()) ? 'Invalid Date' : value.toISOString();

        const prototype = Object.getPrototypeOf(value);
        const type = prototype === null ? '[Object: null prototype]' : prototype.constructor?.name || 'Object';
        const isList = Array.isArray(value);
        if (depth > maxDepth) return '[' + type + ']';

        const inside = item => show(item, depth + 1, [...parents, value], indent + '  ');
        const limit = (items, count) =>
            count > maxItems ? [...items, '... ' + (count - maxItems) + ' more items'] : items;

        if (value instanceof Map) {
            const items = [...value].slice(0, maxItems).map(([key, item]) => inside(key) + ' => ' + inside(item));
            return group(type + '(' + value.size + ') ', '{', limit(items, value.size), '}', indent);
        }
        if (value instanceof Set) {
            const items = [...value].slice(0, maxItems).map(inside);
            return group(type + '(' + value.size + ') ', '{', limit(items, value.size), '}', indent);
        }
        if (value instanceof Promise) {
            const state = promiseState(value);
            const text = state.type === 'pending' ? '<pending>'
                : (state.type === 'rejected' ? '<rejected> ' : '') + inside(state.value);
            return group('Promise ', '{', [text], '}', indent);
        }
        if (isList || ArrayBuffer.isView(value) && 'length' in value) {
            const items = [];
            for (let index = 0; index < Math.min(value.length, maxItems); index++) {
                items.push(index in value ? inside(value[index]) : '<empty item>');
            }
            const prefix = isList && type === 'Array' ? '' : type + '(' + value.length + ') ';
            return group(prefix, '[', limit(items, value.length), ']', indent);
        }

        const items = Object.keys(value).map(key => {
            const {get, set} = Object.getOwnPropertyDescriptor(value, key) ?? {};
            const name = /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(key) ? key : quote(key);
            return name + ': ' + (get ? '[Getter' + (set ? '/Setter' : '') + ']' : set ? '[Setter]' : inside(value[key]));
        });
        return group(type === 'Object' ? '' : type + ' ', '{', items, '}', indent);
    }

    const print = isError => (...values) => write(values.map(value => show(value)).join(' '), isError);
    globalThis.console = {
        log: print(false),
        info: print(false),
        debug: print(false),
        warn: print(true),
        error: print(true),
    };

    const timers = new Map();
    let lastId = 0;
    let lastOrder = 0;
    function add(id, action, delay, args, repeats) {
        if (typeof action !== 'function') throw new TypeError('The timer needs a function');
        const wait = Math.max(1, Number(delay) || 0);
        timers.set(id, {id, action, wait, args, repeats, due: Date.now() + wait, order: ++lastOrder});
        return id;
    }
    globalThis.setTimeout = (action, delay, ...args) => add(++lastId, action, delay, args, false);
    globalThis.setInterval = (action, delay, ...args) => add(++lastId, action, delay, args, true);
    globalThis.clearTimeout = globalThis.clearInterval = id => { timers.delete(id); };
    globalThis.queueMicrotask = action => { Promise.resolve().then(() => action()); };

    const next = () => [...timers.values()].sort((left, right) => left.due - right.due || left.order - right.order)[0];

    // A turn of the event loop: the timers that are due, then what the outside world has answered, then setImmediate.
    const poll = [];
    let immediates = [];
    const quiet = new Set();
    const phases = [
        () => [...timers.values()]
            .filter(timer => timer.due <= Date.now())
            .sort((left, right) => left.due - right.due || left.order - right.order)
            .map(timer => () => {
                if (timers.get(timer.id) !== timer) return false;
                timers.delete(timer.id);
                if (timer.repeats) add(timer.id, timer.action, timer.wait, timer.args, true);
                timer.action(...timer.args);
            }),
        () => poll.splice(0),
        () => {
            const batch = immediates;
            immediates = [];
            return batch.map(immediate => () => (immediate.isOff ? false : immediate.action()));
        },
    ];
    let phase = -1;
    let batch = [];
    const ticks = [];
    return {
        /** Milliseconds until the next timer, or -1 when nothing can happen any more. */
        delay() {
            if (batch.length || poll.length || immediates.length) return 0;
            if ([...timers.keys()].every(id => quiet.has(id))) return -1;
            return Math.max(0, next().due - Date.now());
        },
        /** Runs one callback: between two of them come the microtasks. */
        fire() {
            for (let turn = 0; turn <= phases.length; turn++) {
                while (batch.length) if (batch.shift()() !== false) return;
                phase = (phase + 1) % phases.length;
                batch = phases[phase]();
            }
        },
        /** The queue of process.nextTick. */
        tick() {
            if (!ticks.length) return false;
            while (ticks.length) ticks.shift()();
            return true;
        },
        node: {
            show,
            write,
            nextTick: action => { ticks.push(action); },
            poll: action => { poll.push(action); },
            setImmediate(action) {
                const immediate = {action, isOff: false};
                immediates.push(immediate);
                return immediate;
            },
            clearImmediate: immediate => { if (immediate) immediate.isOff = true; },
            unref: (id, isQuiet) => { quiet[isQuiet ? 'add' : 'delete'](id); },
            isUnref: id => quiet.has(id),
        },
    };
})`;
