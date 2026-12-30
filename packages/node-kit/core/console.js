import {host} from './host.js';
import {stream} from './streams.js';
import {format, inspect} from './util.js';
import {TextDecoder} from './web.js';

/** The runner takes whole lines, and a program can write a part of one. */
class Output {
    rest = '';
    constructor(isError) {
        this.isError = isError;
    }
    write(text) {
        const lines = (this.rest + text).split('\n');
        this.rest = lines.pop();
        for (const line of lines) host.write(line, this.isError);
    }
    finish() {
        if (this.rest) this.write('\n');
    }
}
const outputs = [new Output(false), new Output(true)];
export const finishOutput = () => outputs.forEach(output => output.finish());

export const [stdout, stderr] = outputs.map(output => {
    const decoder = new TextDecoder();
    const result = new stream.Writable({
        autoDestroy: false,
        emitClose: false,
        write(chunk, encoding, done) {
            output.write(decoder.decode(chunk, {stream: true}));
            done();
        },
    });
    // These two never close.
    result.end = (chunk, encoding, done) => {
        if (chunk !== undefined && typeof chunk !== 'function') result.write(chunk, encoding);
        host.nextTick(() => {
            result.emit('finish');
            (typeof chunk === 'function' ? chunk : done)?.();
        });
        return result;
    };
    result.destroy = () => result;
    return Object.assign(result, {isTTY: undefined, fd: output.isError ? 2 : 1});
});

let indent = '';
const counts = new Map();
const starts = new Map();
const print =
    output =>
    (...values) =>
        output.write(format(...values).replace(/^/gm, indent) + '\n');
const [log, error] = outputs.map(print);

function table(rows) {
    if (typeof rows !== 'object' || rows === null) return log(rows);
    const entries = Array.isArray(rows) ? rows.map((row, index) => [String(index), row]) : Object.entries(rows);
    const names = [
        ...new Set(entries.flatMap(([, row]) => (typeof row === 'object' && row !== null ? Object.keys(row) : []))),
    ];
    const hasValues = entries.some(([, row]) => typeof row !== 'object' || row === null);
    const cell = value => inspect(value);
    const lines = [
        ['(index)', ...names, ...(hasValues ? ['Values'] : [])],
        ...entries.map(([key, row]) => {
            const isObject = typeof row === 'object' && row !== null;
            return [
                key,
                ...names.map(name => (isObject && Object.hasOwn(row, name) ? cell(row[name]) : '')),
                ...(hasValues ? [isObject ? '' : cell(row)] : []),
            ];
        }),
    ];
    const widths = lines[0].map((_, column) => Math.max(...lines.map(line => line[column].length)) + 2);
    const draw = line => '│' + line.map((text, column) => ' ' + text.padEnd(widths[column] - 1)).join('│') + '│';
    const rule = ([left, middle, right]) => left + widths.map(width => '─'.repeat(width)).join(middle) + right;
    log([rule('┌┬┐'), draw(lines[0]), rule('├┼┤'), ...lines.slice(1).map(draw), rule('└┴┘')].join('\n'));
}

export const console = {
    log,
    info: log,
    debug: log,
    dir: value => log(inspect(value)),
    error,
    warn: error,
    trace: (...values) => error('Trace: ' + format(...values)),
    table,
    group(...values) {
        if (values.length) log(...values);
        indent += '  ';
    },
    groupEnd: () => (indent = indent.slice(2)),
    count(name = 'default') {
        counts.set(name, (counts.get(name) ?? 0) + 1);
        log(`${name}: ${counts.get(name)}`);
    },
    assert: (value, ...values) => value || error('Assertion failed' + (values.length ? ': ' + format(...values) : '')),
    time: (name = 'default') => starts.set(name, Date.now()),
    timeEnd: (name = 'default') => log(`${name}: ${Date.now() - starts.get(name)}ms`),
    timeLog: (name = 'default') => log(`${name}: ${Date.now() - starts.get(name)}ms`),
};
console.groupCollapsed = console.group;
