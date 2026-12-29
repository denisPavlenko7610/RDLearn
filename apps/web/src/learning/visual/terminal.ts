import type {ShellState} from '../../practice/terminal/computer.ts';
import {isInside, parentOf} from '../../practice/terminal/computer.ts';
import {createSession, type TerminalSetup} from '../../practice/terminal/shell.ts';

/** The folder in which every lesson picture starts. */
const home = '/home/trainee';
const folder = `${home}/station`;

export interface TerminalMoment {
    command: string;
    /** The folder the command was typed in, as the prompt shows it. */
    place: string;
    output: string;
    failed: boolean;
    note: string;
}

/** What is drawn under the commands: branches, a tree of files, computers of a network, work of one computer or containers. */
const modes = ['git', 'files', 'net', 'system', 'docker'] as const;
export type TerminalMode = (typeof modes)[number];
const isMode = (mode: string): mode is TerminalMode => (modes as readonly string[]).includes(mode);

export interface TerminalPicture {
    mode: TerminalMode;
    moments: TerminalMoment[];
    /** The computer after the first `count` commands; 0 is the start. */
    stateAfter: (count: number) => ShellState;
}

interface Source {
    setup: TerminalSetup;
    commands: {line: string; mayFail: boolean; note: string}[];
}

const readServer = (line: string) => {
    const [address, ...closed] = line.split(/\s+/);
    return [address, closed.length ? {closed} : {}] as const;
};

function readSetup(text: string): Partial<TerminalSetup> | undefined {
    try {
        return JSON.parse(text) as Partial<TerminalSetup>;
    } catch {
        return undefined;
    }
}

/** Lists of several `setup` lines are put together, so that every host may have its own line. */
function join(all: Partial<TerminalSetup>, part: Partial<TerminalSetup> | undefined): Partial<TerminalSetup> {
    const {hosts = [], processes = [], services = [], docker, ...rest} = part ?? {};
    return {
        ...all,
        ...rest,
        files: {...all.files, ...rest.files},
        docker: {
            programs: [...(all.docker?.programs ?? []), ...(docker?.programs ?? [])],
            accounts: docker?.accounts ?? all.docker?.accounts,
        },
        hosts: [...(all.hosts ?? []), ...hosts],
        processes: [...(all.processes ?? []), ...processes],
        services: [...(all.services ?? []), ...services],
    };
}

/**
 * Commands that prepare the computer, `---`, then `$ command` with a `>` note after it. `$!` marks a command that fails.
 * A line `server https://... main` before `---` adds an empty repository that others see; branches after the address
 * change only through a pull request. A line `setup {...}` describes hosts, processes and services as an exercise does.
 */
function readSource(source: string): Source | undefined {
    const [before, after] = source.replace(/\r\n/g, '\n').split(/^---\n/m);
    if (after === undefined) return undefined;
    const lines = before.split('\n').filter(line => line.trim());
    const servers = lines.filter(line => line.startsWith('server ')).map(line => line.slice(7).trim());
    const described = lines.filter(line => line.startsWith('setup ')).map(line => readSetup(line.slice(6)));
    if (described.includes(undefined)) return undefined;
    const setup: TerminalSetup = {
        home,
        cwd: folder,
        files: {},
        ...described.reduce<Partial<TerminalSetup>>(join, {}),
        prepare: lines.filter(line => !/^(server|setup) /.test(line)),
        ...(servers.length ? {git: {remotes: Object.fromEntries(servers.map(readServer))}} : {}),
    };
    const commands = after
        .split(/^(?=\$)/m)
        .filter(part => part.trim())
        .map(part => {
            const [first, ...rest] = part.trim().split('\n');
            const [, mark, line] = /^\$(!?) (.+)$/.exec(first) ?? [];
            const notes = rest.map(item => /^> (.+)$/.exec(item)?.[1]);
            return line && notes.length && notes.every(Boolean)
                ? {line, mayFail: mark === '!', note: notes.join(' ')}
                : undefined;
        });
    if (!commands.length || commands.some(command => !command)) return undefined;
    return {setup, commands: commands as Source['commands']};
}

const promptOf = (cwd: string) => (cwd === home || isInside(cwd, home) ? `~${cwd.slice(home.length)}` : cwd);

export function parseTerminal(mode: string, source: string): TerminalPicture | undefined {
    const parsed = readSource(source);
    if (!parsed || !isMode(mode)) return undefined;
    const {setup, commands} = parsed;
    const stateAfter = (count: number) => {
        const {state, run} = createSession(setup);
        for (const {line} of commands.slice(0, count)) run(line);
        return state;
    };
    const {run} = createSession(setup);
    const moments = commands.map(({line, note}) => {
        const {command, cwd, stdout, stderr, code} = run(line);
        return {command, place: promptOf(cwd), output: (stdout + stderr).trimEnd(), failed: code !== 0, note};
    });
    return {mode, moments, stateAfter};
}

/** What an author got wrong: a command fails without `$!`, or a line of the preparation does. */
export function findTerminalMistake(mode: string, source: string): string | undefined {
    const parsed = readSource(source);
    if (!parsed) return 'no commands to prepare, "---" and "$ command" lines with a ">" note';
    if (!isMode(mode)) return `the picture must be one of ${modes.join(', ')}`;
    const {run} = createSession({...parsed.setup, prepare: undefined});
    for (const line of parsed.setup.prepare ?? []) {
        const step = run(line);
        if (step.problem) return `"${line}" fails: ${step.stderr.trim()}`;
    }
    const session = createSession(parsed.setup);
    for (const {line, mayFail} of parsed.commands) {
        const step = session.run(line);
        if ((step.code !== 0) !== mayFail)
            return `"${line}" ${mayFail ? 'does not fail' : `fails: ${step.stderr.trim()}`}`;
    }
    return undefined;
}

export interface FileRow {
    path: string;
    name: string;
    depth: number;
    isFolder: boolean;
    isHere: boolean;
    change?: 'new' | 'edited';
}

/** Files of the lesson folder as a tree, with what the last command changed. */
export function listFiles(state: ShellState, before?: ShellState): FileRow[] {
    const visible = [...state.files.keys()]
        .filter(path => path === folder || isInside(path, folder))
        .filter(path => !path.includes('/.git'));
    const depthOf = (path: string) => path.split('/').length - folder.split('/').length;
    const keyOf = (path: string) => path.replaceAll('/', '\u0000');
    return visible
        .sort((a, b) => (keyOf(a) < keyOf(b) ? -1 : 1))
        .map(path => {
            const text = state.files.get(path);
            return {
                path,
                name: path.slice(parentOf(path).length + 1),
                depth: depthOf(path),
                isFolder: text === null,
                isHere: path === state.cwd,
                change:
                    !before || before.files.get(path) === text ? undefined : before.files.has(path) ? 'edited' : 'new',
            };
        });
}

export interface HostRow {
    name: string;
    address: string;
    ports: {port: number; secure: boolean}[];
    /** The last command spoke with this computer. */
    isAsked: boolean;
    /** Requests of the last command, in their order. */
    requests: {method: string; path: string; status: number}[];
}

/** Computers of the network, and what the last command asked them. */
export function listHosts(state: ShellState, before: ShellState | undefined, command: string): HostRow[] {
    const requests = state.requests.slice(before?.requests.length ?? 0);
    const words = command.split(/[^\w.-]+/);
    return (state.setup.hosts ?? []).map(({name, address, services = []}) => {
        const own = requests
            .map(({method, url, status}) => ({method, status, url: new URL(url)}))
            .filter(({url}) => url.hostname === name)
            .map(({method, status, url}) => ({method, status, path: url.pathname + url.search}));
        return {
            name,
            address,
            ports: services.map(({port, certificate}) => ({port, secure: certificate !== undefined})),
            isAsked: own.length > 0 || words.includes(name) || words.includes(address),
            requests: own,
        };
    });
}
