import {EventEmitter} from './events.js';
import {codeError, host} from './host.js';
import {files} from './files.js';

const started = Date.now();
export const cwd = '/home/user/app';

export const process = Object.create(EventEmitter.prototype, {
    [Symbol.toStringTag]: {value: 'process'},
});
EventEmitter.call(process);
Object.assign(process, {
    title: 'node',
    version: 'v26.15.1',
    versions: {node: '26.15.1'},
    release: {name: 'node', lts: 'LTS'},
    platform: 'linux',
    arch: 'x64',
    pid: 4242,
    ppid: 4241,
    argv: ['/usr/local/bin/node', `${cwd}/app.js`],
    execArgv: [],
    execPath: '/usr/local/bin/node',
    env: {PATH: '/usr/local/bin:/usr/bin:/bin', HOME: '/home/user', USER: 'user'},
    exitCode: undefined,
    cwd: () => cwd,
    uptime: () => (Date.now() - started) / 1000,
    hrtime: Object.assign(
        previous => {
            const passed = Date.now() - started;
            const time = [Math.floor(passed / 1000), (passed % 1000) * 1e6];
            if (!previous) return time;
            const difference = (time[0] - previous[0]) * 1e9 + time[1] - previous[1];
            return [Math.floor(difference / 1e9), difference % 1e9];
        },
        {bigint: () => BigInt(Date.now() - started) * 1000000n},
    ),
    memoryUsage: () => {
        const {used, total} = host.memory();
        return {rss: total + 30_000_000, heapTotal: total, heapUsed: used, external: 1_500_000, arrayBuffers: 10_000};
    },
    nextTick(action, ...values) {
        if (typeof action !== 'function') {
            throw codeError(
                TypeError,
                'ERR_INVALID_ARG_TYPE',
                `The "callback" argument must be of type function. Received ${String(action)}`,
            );
        }
        host.nextTick(() => action(...values));
    },
    exit(code = process.exitCode ?? 0) {
        process.exitCode = code;
        finish();
        process.onExit();
        host.exit();
        // The runner stops the program at its next check, and nothing may run before it.
        for (;;);
    },
    kill(pid, signal = 'SIGTERM') {
        if (pid !== process.pid) throw codeError(Error, 'ESRCH', 'kill ESRCH', {errno: -3, syscall: 'kill'});
        host.poll(() => {
            if (!process.emit(signal, signal, signal === 'SIGINT' ? 2 : 15))
                process.exit(signal === 'SIGINT' ? 130 : 143);
        });
        return true;
    },
    emitWarning(warning, type = 'Warning') {
        console.error(
            `(node:${process.pid}) ${typeof warning === 'string' ? `${type}: ${warning}` : host.show(warning)}`,
        );
    },
    loadEnvFile(path = '.env') {
        for (const [name, value] of Object.entries(parseEnv(files.readFileSync(path, 'utf8'))))
            process.env[name] ??= value;
    },
    getuid: () => 1000,
    umask: () => 0o22,
    abort: () => host.exit(),
});
// Everything in the environment is text.
process.env = new Proxy(process.env, {
    set: (target, name, value) => ((target[name] = String(value)), true),
    defineProperty: (target, name, descriptor) =>
        Reflect.defineProperty(target, name, {...descriptor, value: String(descriptor.value)}),
});

let finished = false;
/** The last event of a program: only synchronous code works in it. */
export function finish() {
    if (finished) return;
    finished = true;
    process.emit('exit', process.exitCode ?? 0);
}

export function parseEnv(text) {
    const result = {};
    for (const [, name, double, single, bare] of text.matchAll(
        /^[ \t]*(?:export[ \t]+)?([\w.-]+)[ \t]*=[ \t]*(?:"([^"]*)"|'([^']*)'|([^\n#]*))/gm,
    )) {
        result[name] = double?.replaceAll('\\n', '\n') ?? single ?? bare.trim();
    }
    return result;
}
