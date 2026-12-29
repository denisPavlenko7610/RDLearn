import type {Command} from './command.ts';
import {createDockerState, type DockerSetup, type DockerState} from './docker/model.ts';
import {createGitState, createRepository, type GitState, type RemoteRepository} from './git/model.ts';
/** The pretend computer: what an exercise describes and what the commands change. See Docs/ADR-021. */
export interface TerminalProcess {
    pid: number;
    name: string;
    memoryMb: number;
    /** The port the process listens on. */
    port?: number;
    /** Ignores a polite request to stop. */
    stubborn?: true;
    /** Only this user and root may stop it; without an owner anyone may. */
    owner?: string;
}

export interface TerminalPage {
    /** GET when absent. */
    method?: string;
    path: string;
    /** Headers the request must have. */
    headers?: Record<string, string>;
    /** The body the request must have. */
    sent?: string;
    status: number;
    body: string;
    responseHeaders?: Record<string, string>;
    /** Answers a single time; the next request goes to the next page that fits. */
    once?: true;
    /** The request arrives, but the answer gets lost on the way back. */
    lost?: true;
    /** Of a program in a container: the body of the request is added to this file. */
    saves?: string;
}

export interface TerminalHost {
    name: string;
    address: string;
    /** The host does not answer at all. */
    down?: true;
    services?: {
        port: number;
        /** The port speaks HTTPS, and this is the state of its certificate. */
        certificate?: 'valid' | 'expired' | 'wrong-host' | 'self-signed';
        pages: TerminalPage[];
    }[];
}

/** A port of a container: its pages come from the files inside, and every request gets into its log. */
export interface LiveService {
    port: number;
    certificate?: undefined;
    pages: TerminalPage[];
    onAnswer: (method: string, path: string, page: TerminalPage, body: string) => void;
    /** The port is published, but nobody listens behind it. */
    isDeaf?: boolean;
}

export interface GuestHost {
    down?: undefined;
    name: string;
    address: string;
    services: LiveService[];
}

export type ServiceStatus = 'running' | 'stopped' | 'failed';

export interface TerminalService {
    name: string;
    status: ServiceStatus;
    /** Starts together with the computer. */
    enabled?: true;
    /** The user the service works as; root when absent. */
    user?: string;
    memoryMb?: number;
    port?: number;
    /** A file the service has to read in order to start. */
    needs?: string;
    log?: string;
}

export interface TerminalSetup {
    home: string;
    cwd: string;
    /** Absolute path to text; `null` marks a folder. Parent folders appear by themselves. */
    files: Record<string, string | null>;
    /** Rights that differ from the usual ones; `mode` is written as in chmod: "640". */
    access?: Record<string, {owner?: string; mode?: string}>;
    /** The learner may act as root through sudo. */
    sudo?: true;
    env?: Record<string, string>;
    processes?: TerminalProcess[];
    services?: TerminalService[];
    hosts?: TerminalHost[];
    /** Git works everywhere; this describes what is there before the learner comes. */
    git?: {
        /** Nobody has introduced themselves to Git yet. */
        anonymous?: true;
        /** Repositories that others see, by address; branches in `closed` change only through a pull request. */
        remotes?: Record<string, {closed?: string[]}>;
    };
    docker?: DockerSetup;
    /** Lines run before the learner sees the terminal: they make the history of a repository. */
    prepare?: string[];
}

export type ShellProblem =
    | 'unknown-command'
    | 'unsupported'
    | 'usage'
    | 'path'
    | 'folder'
    | 'process'
    | 'network'
    | 'permission'
    | 'service'
    | 'git'
    | 'docker';

export interface TerminalRequest {
    method: string;
    url: string;
    /** Names in lower case. */
    headers: Record<string, string>;
    body: string;
    status: number;
}

export interface ShellState {
    setup: TerminalSetup;
    /** Who the current command works as. */
    user: string;
    cwd: string;
    /** Where `cd -` leads. */
    previousCwd?: string;
    files: Map<string, string | null>;
    access: Map<string, {owner: string; mode: number}>;
    /** Files with text the learner put there. */
    written: Set<string>;
    env: Map<string, {value: string; exported: boolean}>;
    processes: TerminalProcess[];
    /** Numbers are not reused, so a restarted service is easy to tell. */
    nextPid: number;
    services: (TerminalService & {pid?: number; log: string})[];
    requests: TerminalRequest[];
    /** Lines typed so far. */
    history: string[];
    git: GitState;
    docker: DockerState;
    /** The shell works inside a container: it has the programs of its image and sees the network of the container. */
    guest?: {commands: Command[]; has: (name: string) => boolean; findHost: (name: string) => GuestHost | undefined};
    /** Pages with `once` that have already answered. */
    answered: Set<TerminalPage>;
    /** The exit code of the last command. */
    code: number;
    stderr: string;
    problem?: ShellProblem;
    echoed: boolean;
    /** Commands left for the typed line, so that a script calling itself ends. */
    budget: number;
    script?: {path: string; args: string[]; strict: boolean; depth: number};
}

/** Doubling a file with `cat` must not eat the memory of the page. */
export const maxFileLength = 100_000;
export const userName = 'trainee';
/** Who signs the commits of the learner until Git is told otherwise. */
const learnerName = 'Trainee';
const learnerEmail = 'trainee@horizon.example';

export class ShellError extends Error {
    readonly problem: ShellProblem;
    readonly code: number;

    constructor(problem: ShellProblem, message: string, code = problem === 'usage' ? 2 : 1) {
        super(message);
        this.problem = problem;
        this.code = code;
    }
}

export const baseName = (path: string) => path.slice(path.lastIndexOf('/') + 1);
export const parentOf = (path: string) => path.slice(0, path.lastIndexOf('/')) || '/';
export const isInside = (path: string, folder: string) =>
    path.startsWith(folder === '/' ? '/' : folder + '/') && path !== folder;
export const isFolder = (state: ShellState, path: string) => state.files.get(path) === null;

/** An absolute path without `.`, `..` and repeated separators. */
export function resolvePath(state: ShellState, path: string): string {
    const home = state.setup.home;
    const full =
        path === '~' || path.startsWith('~/')
            ? home + path.slice(1)
            : path.startsWith('/')
              ? path
              : `${state.cwd}/${path}`;
    const parts: string[] = [];
    for (const part of full.split('/')) {
        if (part === '..') parts.pop();
        else if (part && part !== '.') parts.push(part);
    }
    return '/' + parts.join('/');
}

export function childrenOf(state: ShellState, folder: string): string[] {
    return [...state.files.keys()].filter(path => path !== '/' && parentOf(path) === folder).sort();
}

export const readRight = 4;
export const writeRight = 2;
export const runRight = 1;

/** Rights of the owner and of everyone else; the group is shown but plays no part. */
export function mayUse(state: ShellState, path: string, right: number, user = state.user): boolean {
    const access = state.access.get(path);
    if (!access) return true;
    if (user === 'root') return right !== runRight || isFolder(state, path) || (access.mode & 0o111) !== 0;
    return ((access.owner === user ? access.mode >> 6 : access.mode) & right) === right;
}

/** Every folder on the way must let the user through. */
export function mayReach(state: ShellState, path: string, user = state.user): boolean {
    for (let folder = parentOf(path); ; folder = parentOf(folder)) {
        if (isFolder(state, folder) && !mayUse(state, folder, runRight, user)) return false;
        if (folder === '/') return true;
    }
}

function demand(state: ShellState, name: string, shown: string, path: string, right: number) {
    if (!mayReach(state, path) || !mayUse(state, path, right)) {
        throw new ShellError('permission', `${name}: ${shown}: Permission denied`);
    }
}

export const demandRead = (state: ShellState, name: string, shown: string, path: string) =>
    demand(state, name, shown, path, readRight);
export const demandWrite = (state: ShellState, name: string, shown: string, path: string) =>
    demand(state, name, shown, path, writeRight);

/** Adds a file or a folder on behalf of the current user. */
export function create(
    state: ShellState,
    name: string,
    shown: string,
    path: string,
    text: string | null,
    mode?: number,
) {
    const folder = parentOf(path);
    if (!isFolder(state, folder)) throw new ShellError('path', `${name}: ${shown}: No such file or directory`);
    demandWrite(state, name, shown, folder);
    state.files.set(path, text);
    state.access.set(path, {owner: state.user, mode: mode ?? (text === null ? 0o755 : 0o644)});
}

export function writeFile(state: ShellState, name: string, shown: string, text: string) {
    if (shown === '/dev/null' || shown.toLowerCase() === '$null') return;
    const path = resolvePath(state, shown);
    if (isFolder(state, path)) throw new ShellError('folder', `${name}: ${shown}: Is a directory`);
    if (text.length > maxFileLength) throw new ShellError('unsupported', `${name}: ${shown}: File too large`);
    if (state.files.has(path)) {
        demandWrite(state, name, shown, path);
        state.files.set(path, text);
    } else create(state, name, shown, path, text);
    state.written.add(path);
}

export function remove(state: ShellState, path: string) {
    state.files.delete(path);
    state.access.delete(path);
    state.written.delete(path);
}

function createGit({git}: TerminalSetup): GitState {
    const state = createGitState();
    if (!git?.anonymous) {
        state.settings.set('user.name', learnerName);
        state.settings.set('user.email', learnerEmail);
    }
    for (const [address, {closed = []}] of Object.entries(git?.remotes ?? {})) {
        const remote: RemoteRepository = {...createRepository(''), closed};
        state.remotes.set(address, remote);
    }
    return state;
}

export function createShell(setup: TerminalSetup): ShellState {
    const files = new Map<string, string | null>([['/', null]]);
    for (const [path, text] of Object.entries({...setup.files, [setup.home]: null, [setup.cwd]: null})) {
        for (let folder = parentOf(path); folder !== '/'; folder = parentOf(folder)) files.set(folder, null);
        files.set(path, text);
    }
    const access = new Map(
        [...files].map(([path, text]) => {
            const own = path === setup.home || isInside(path, setup.home);
            const special = setup.access?.[path];
            return [
                path,
                {
                    owner: special?.owner ?? (own ? userName : 'root'),
                    mode: special?.mode ? parseInt(special.mode, 8) : text === null ? 0o755 : 0o644,
                },
            ];
        }),
    );
    const env = {HOME: setup.home, USER: userName, PATH: '/usr/bin', ...setup.env};
    const state: ShellState = {
        setup,
        user: userName,
        cwd: setup.cwd,
        files,
        access,
        written: new Set(),
        env: new Map(Object.entries(env).map(([name, value]) => [name, {value, exported: true}])),
        processes: [...(setup.processes ?? [])],
        nextPid: Math.max(300, ...(setup.processes ?? []).map(process => process.pid)) + 1,
        services: (setup.services ?? []).map(service => ({...service, log: service.log ?? ''})),
        requests: [],
        history: [],
        git: createGit(setup),
        docker: createDockerState(setup.docker?.accounts),
        answered: new Set(),
        code: 0,
        stderr: '',
        echoed: false,
        budget: 0,
    };
    for (const service of state.services) if (service.status === 'running') spawn(state, service);
    return state;
}

/** Gives a started service its process. */
export function spawn(state: ShellState, service: ShellState['services'][number]) {
    const pid = state.nextPid++;
    const {name, port, memoryMb = 40, user: owner = 'root'} = service;
    state.processes = [...state.processes, {pid, name, memoryMb, port, owner}];
    service.pid = pid;
    service.status = 'running';
}
