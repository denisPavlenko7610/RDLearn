/** Containers of the pretend Docker: their files, their network and what happens when a program starts in them. */
import {
    ShellError,
    createShell,
    isInside,
    type GuestHost,
    type LiveService,
    type ShellState,
    type TerminalPage,
} from '../computer.ts';
import type {ShellStep} from '../shell.ts';
import {growTree} from './catalog.ts';
import {guestCommands, redisFile, type BuildNote} from './guest-commands.ts';
import type {Container, DockerProgram, FileTree, Mount} from './model.ts';

export type RunLine = (state: ShellState, line: string) => ShellStep;

export const dockerFail = (message: string, code = 1): never => {
    throw new ShellError('docker', message, code);
};
export const daemonFail = (message: string, code = 1): never =>
    dockerFail(`Error response from daemon: ${message}`, code);

export const shortId = (id: string) => id.slice(0, 12);

/** Files of a folder with paths that start at this folder. */
export function cutTree(tree: FileTree, folder: string): [string, string | null][] {
    return [...tree]
        .filter(([path]) => isInside(path, folder))
        .map(([path, text]) => [folder === '/' ? path : path.slice(folder.length), text]);
}

function readMount(state: ShellState, {kind, source}: Mount): [string, string | null][] | string {
    if (kind === 'volume') return cutTree(state.docker.volumes.get(source)?.files ?? new Map(), '/');
    const own = state.files.get(source);
    return typeof own === 'string' ? own : cutTree(state.files, source);
}

/** What a program inside sees: files of the container with everything mounted over them. */
export function viewFiles(state: ShellState, container: Container): FileTree {
    const tree: FileTree = new Map(container.files);
    for (const mount of container.mounts) {
        const {target} = mount;
        for (const path of tree.keys()) if (isInside(path, target)) tree.delete(path);
        const found = readMount(state, mount);
        for (const [path, text] of growTree([[target, typeof found === 'string' ? found : null]])) tree.set(path, text);
        if (typeof found !== 'string') for (const [path, text] of found) tree.set(target + path, text);
    }
    return tree;
}

const mountOf = ({mounts}: Container, path: string) =>
    mounts
        .filter(({target}) => path === target || isInside(path, target))
        .sort((a, b) => b.target.length - a.target.length)[0];

/** Puts one file where it really lives: in a volume, in a folder of the computer or in the container. */
export function saveFile(
    state: ShellState,
    container: Container,
    path: string,
    text: string | null | undefined,
): boolean {
    const mount = mountOf(container, path);
    if (mount?.readOnly) return false;
    const inside = mount ? path.slice(mount.target.length) : path;
    const tree =
        mount?.kind === 'volume'
            ? state.docker.volumes.get(mount.source)!.files
            : mount
              ? state.files
              : container.files;
    const full = mount?.kind === 'bind' ? mount.source + inside : inside || '/';
    if (text === undefined) tree.delete(full);
    else
        for (const [place, value] of growTree([[full, text]]))
            if (value !== null || !tree.has(place)) tree.set(place, value);
    return true;
}

const fill = (text: string, {env, id}: Container) =>
    text.replace(/\$(\w+)/g, (whole, name: string) => (name === 'HOSTNAME' ? shortId(id) : (env[name] ?? whole)));

const isRunning = ({status}: Container) => status === 'running';
export const fullEnv = (container: Container) => ({...container.image.env, ...container.env});
export const workdirOf = (container: Container) => container.workdir ?? container.image.workdir;
export const userOf = (container: Container) => container.user ?? container.image.user;

/** The words that start the container; the wrapper of official images only prepares files. */
export function commandOf({entrypoint, command, image}: Container): string[] {
    const start = entrypoint ?? image.entrypoint;
    const rest = command ?? (entrypoint ? [] : image.command);
    return [...start.filter(word => word !== 'docker-entrypoint.sh'), ...rest];
}

/** What runs now, with the scripts of package.json opened. */
function lineOf(state: ShellState, container: Container): string {
    const line = commandOf(container).join(' ');
    const script = /^npm (?:run )?([\w:-]+)$/.exec(line)?.[1];
    if (!script) return line;
    const found = readJson(viewFiles(state, container).get(join(workdirOf(container), 'package.json')));
    return found?.scripts?.[script] ?? line;
}

export const join = (folder: string, path: string) =>
    path.startsWith('/') ? path : `${folder === '/' ? '' : folder}/${path.replace(/^\.\//, '')}`;

interface Package {
    scripts?: Record<string, string>;
    dependencies?: Record<string, string>;
}

export function readJson(text: string | null | undefined): Package | undefined {
    try {
        return text ? (JSON.parse(text) as Package) : undefined;
    } catch {
        return undefined;
    }
}

function describeProgram(state: ShellState, container: Container): DockerProgram | undefined {
    const line = lineOf(state, container);
    const own = state.setup.docker?.programs?.find(
        ({command}) => command === line || command === commandOf(container).join(' '),
    );
    if (own) return own;
    const files = viewFiles(state, container);
    const [name, ...args] = line.split(' ');
    if (name === 'nginx') {
        const port = Number(/listen\s+(\d+)/.exec(files.get('/etc/nginx/conf.d/default.conf') ?? '')?.[1] ?? 80);
        return {command: line, port, log: 'start worker processes', memoryMb: 8};
    }
    if (name === 'redis-server')
        return {command: line, port: 6379, log: 'Ready to accept connections tcp', memoryMb: 12};
    if (name === 'postgres') return {command: line, port: 5432, memoryMb: 60};
    if (line === '/hello') return {command: line, log: files.get('/hello')!.trimEnd(), exits: 0};
    if (name === 'sleep' || line === 'tail -f /dev/null') return {command: line, memoryMb: 1};
    if (/^(?:\/bin\/)?(?:sh|bash|node|python3?)$/.test(name) && !args.length)
        return container.terminal ? {command: line, memoryMb: 1} : {command: line, exits: 0};
    return undefined;
}

/** Pages of a web server inside: those an exercise described or the files of nginx. */
function pagesOf(state: ShellState, container: Container, program: DockerProgram): TerminalPage[] {
    const files = viewFiles(state, container);
    if (program.pages) {
        return program.pages.map(page => ({
            ...page,
            // `@/data/menu.txt` answers with what the file holds now.
            body: page.body.startsWith('@/')
                ? (files.get(page.body.slice(1)) ?? '')
                : fill(page.body, {...container, env: fullEnv(container)}),
        }));
    }
    if (!program.command.startsWith('nginx')) return [];
    const root = '/usr/share/nginx/html';
    return cutTree(files, root).flatMap(([path, text]) => {
        if (text === null) return [];
        const page = {path, status: 200, body: text};
        return path.endsWith('/index.html') ? [page, {...page, path: path.slice(0, -'index.html'.length)}] : [page];
    });
}

function serviceOf(state: ShellState, container: Container, port: number): LiveService | undefined {
    const program = describeProgram(state, container);
    if (!isRunning(container) || !program || program.port !== port) return undefined;
    return {
        port,
        pages: pagesOf(state, container, program),
        onAnswer: (method, path, page, body) => {
            container.log += `${method} ${path} ${page.status}\n`;
            if (page.saves) {
                const before = viewFiles(state, container).get(page.saves) ?? '';
                saveFile(state, container, page.saves, `${before}${body}\n`);
            }
        },
    };
}

/** What answers on a port of the computer because a container published it. */
export function findPublished(state: ShellState, port: number): LiveService | undefined {
    for (const container of state.docker.containers.filter(isRunning)) {
        const published = container.ports.find(({host}) => host === port);
        if (!published) continue;
        const service = serviceOf(state, container, published.inside);
        const isLocal = describeProgram(state, container)?.local;
        return service && !isLocal ? {...service, port} : {port, pages: [], onAnswer: () => {}, isDeaf: true};
    }
    return undefined;
}

const addressOf = (state: ShellState, container: Container) =>
    `172.${17 + Math.max(0, [...state.docker.networks.keys()].indexOf(container.networks[0]) - 2)}.0.${state.docker.containers.indexOf(container) + 2}`;

/** Containers know one another by name only in a network that someone created. */
function neighbourOf(state: ShellState, container: Container, name: string): Container | undefined {
    const shared = container.networks.filter(network => network !== 'bridge');
    return state.docker.containers.find(
        other =>
            isRunning(other) &&
            (other.name === name || other.aliases.includes(name)) &&
            other.networks.some(network => shared.includes(network)),
    );
}

export function findNeighbour(state: ShellState, container: Container, name: string): GuestHost | undefined {
    if (name === 'localhost' || name === '127.0.0.1') return hostOf(state, container, 'localhost', '127.0.0.1');
    const found = neighbourOf(state, container, name);
    if (found) return hostOf(state, found, name, addressOf(state, found));
    const near = state.docker.containers.find(
        other =>
            isRunning(other) &&
            addressOf(state, other) === name &&
            other.networks.some(item => container.networks.includes(item)),
    );
    return near && hostOf(state, near, near.name, name);
}

function hostOf(state: ShellState, container: Container, name: string, address: string): GuestHost {
    const program = describeProgram(state, container);
    const hears = program?.port !== undefined && (!program.local || name === 'localhost');
    const service = hears ? serviceOf(state, container, program.port!) : undefined;
    return {name, address, services: service ? [service] : []};
}

interface InsideOptions {
    user?: string;
    env?: Record<string, string>;
    workdir?: string;
    /** A step of a build: what it adds besides files. */
    note?: BuildNote;
}

/** Runs one line in the container as its user. */
export function runInside(
    state: ShellState,
    container: Container,
    line: string,
    runLine: RunLine,
    {user = userOf(container), env = {}, workdir = workdirOf(container), note}: InsideOptions = {},
): ShellStep {
    const guest = createShell({
        home: '/root',
        cwd: workdir,
        files: {},
        env: {...fullEnv(container), ...env, HOSTNAME: shortId(container.id)},
    });
    const files = viewFiles(state, container);
    const {owners} = container.image;
    const ownerOf = (path: string) =>
        Object.keys(owners)
            .filter(place => path === place || isInside(path, place))
            .sort((a, b) => b.length - a.length)
            .map(place => owners[place])[0] ?? 'root';
    guest.user = user.split(':')[0];
    guest.files = new Map(files);
    guest.access = new Map(
        [...files].map(([path, text]) => [
            path,
            {owner: ownerOf(path), mode: path === '/tmp' ? 0o777 : text === null ? 0o755 : 0o644},
        ]),
    );
    const program = describeProgram(state, container);
    guest.processes = [
        {pid: 1, name: lineOf(state, container), memoryMb: program?.memoryMb ?? 40, port: program?.port},
    ];
    guest.guest = {
        commands: guestCommands(container, {
            note,
            reach: (host, sent) => {
                const neighbour = neighbourOf(state, container, host);
                return neighbour && runInside(state, neighbour, sent, runLine);
            },
        }),
        has: name => hasProgram(container, guest.files, name) || (note?.tools.includes(name) ?? false),
        findHost: name => findNeighbour(state, container, name),
    };
    const step = runLine(guest, line);
    if (note) {
        for (const [path, {owner}] of guest.access)
            if (guest.files.has(path) && owner !== ownerOf(path)) owners[path] = owner;
    }
    let refused = '';
    for (const [path, text] of guest.files) {
        if (files.get(path) !== text && !saveFile(state, container, path, text)) refused = path;
    }
    for (const path of files.keys())
        if (!guest.files.has(path) && !saveFile(state, container, path, undefined)) refused = path;
    return refused
        ? {...step, stderr: `${step.stderr}sh: can't create ${refused}: Read-only file system\n`, code: 1}
        : step;
}

export const isShellCommand = (words: readonly string[]) =>
    /^(?:\/bin\/)?(?:sh|bash|ash)$/.test(words[0] ?? '') && words[1] === '-c';
export const quote = (word: string) => (/^[\w./:=@%+,-]+$/.test(word) ? word : `'${word.replaceAll("'", `'"'"'`)}'`);
export const toLine = (words: readonly string[]) =>
    isShellCommand(words) ? words.slice(2).join(' ') : words.map(quote).join(' ');

/** Programs that the shell of the terminal does not know: they start only when the image has them. */
const outside = [
    'bash',
    'curl',
    'git',
    'node',
    'npm',
    'npx',
    'python',
    'python3',
    'pip',
    'dotnet',
    'psql',
    'pg_isready',
    'redis-cli',
    'nginx',
];

export function hasProgram(container: Container, files: FileTree, name: string): boolean {
    const {tools} = container.image;
    if (!tools.length) return files.has(name);
    const short = name
        .replace(/^.*\//, '')
        .replace(/^python3$/, 'python')
        .replace(/^npx$/, 'npm');
    if (['ping', 'nslookup', 'wget'].includes(short)) return tools.includes('apk') || tools.includes(short);
    if (outside.includes(short)) return tools.includes(short);
    if (['uvicorn', 'fastapi', 'flask', 'gunicorn', 'celery'].includes(short)) return files.has(`${packages}/${short}`);
    return true;
}

export const packages = '/usr/local/lib/python3.14/site-packages';

/** Why a program ends as soon as it starts: a file, a package or a variable is missing. */
function findTrouble(
    state: ShellState,
    container: Container,
    program?: DockerProgram,
): {log: string; code: number} | undefined {
    const files = viewFiles(state, container);
    const workdir = workdirOf(container);
    const line = lineOf(state, container);
    const env = fullEnv(container);
    const file = /^(node|python3?|dotnet)(?: -\S+)* (\S+\.(?:[cm]?js|ts|py|dll))\b/.exec(line);
    if (file && typeof files.get(join(workdir, file[2])) !== 'string') {
        const path = join(workdir, file[2]);
        return file[1] === 'node'
            ? {log: `Error: Cannot find module '${path}'\n`, code: 1}
            : file[1] === 'dotnet'
              ? {log: `The application '${file[2]}' does not exist or is not a managed .dll or .exe.\n`, code: 145}
              : {log: `python: can't open file '${path}': [Errno 2] No such file or directory\n`, code: 2};
    }
    const [dependency] = Object.keys(readJson(files.get(join(workdir, 'package.json')))?.dependencies ?? {});
    if (file?.[1] === 'node' && dependency && !files.has(join(workdir, `node_modules/${dependency}`)))
        return {log: `Error: Cannot find module '${dependency}'\n`, code: 1};
    if (file?.[1].startsWith('python') || /^(?:uvicorn|fastapi) /.test(line)) {
        const missing = readRequirements(files.get(join(workdir, 'requirements.txt'))).find(
            name => !files.has(`${packages}/${name}`),
        );
        if (missing) return {log: `ModuleNotFoundError: No module named '${missing}'\n`, code: 1};
    }
    if (
        line.startsWith('postgres') &&
        !env.POSTGRES_PASSWORD &&
        env.POSTGRES_HOST_AUTH_METHOD !== 'trust' &&
        !files.has(`${env.PGDATA}/PG_VERSION`)
    )
        return {
            log: 'Error: Database is uninitialized and superuser password is not specified.\n       You must specify POSTGRES_PASSWORD to a non-empty value for the\n       superuser. For example, "-e POSTGRES_PASSWORD=password" on "docker run".\n',
            code: 1,
        };
    const variable = program?.env?.find(name => !env[name]);
    if (variable) return {log: `Error: environment variable ${variable} is not set\n`, code: 1};
    if (program?.needs && !files.has(program.needs))
        return {log: `Error: cannot open ${program.needs}: no such file or directory\n`, code: 1};
    const [host, port] =
        program?.connects?.replace(/\$(\w+)/g, (_, name: string) => env[name] || 'localhost').split(':') ?? [];
    if (!host) return undefined;
    const neighbour = findNeighbour(state, container, host);
    if (!neighbour) return {log: `Error: getaddrinfo ENOTFOUND ${host}\n`, code: 1};
    if (!neighbour.services.some(service => service.port === Number(port)))
        return {log: `Error: connect ECONNREFUSED ${host}:${port}\n`, code: 1};
    const isWarming = state.docker.containers.some(
        item => item.warming && (item.name === host || item.aliases.includes(host)),
    );
    return isWarming ? {log: `Error: ${host}:${port}: the database system is starting up\n`, code: 1} : undefined;
}

export const readRequirements = (text: string | null | undefined) =>
    (text ?? '')
        .split('\n')
        .map(line => /^\s*([\w-]+)/.exec(line)?.[1].toLowerCase() ?? '')
        .filter(Boolean);

function finish(container: Container, code: number) {
    const {restart} = container;
    container.code = code;
    const again =
        restart === 'always' || restart === 'unless-stopped' || (restart.startsWith('on-failure') && code !== 0);
    container.status = again ? 'restarting' : 'exited';
}

/** Starts the program of a container; it may end at once, and then its log tells why. */
export function start(state: ShellState, container: Container, runLine: RunLine) {
    const taken = container.ports.find(
        ({host}) =>
            state.processes.some(({port}) => port === host) ||
            state.docker.containers.some(
                other => other !== container && isRunning(other) && other.ports.some(item => item.host === host),
            ),
    );
    if (taken) {
        daemonFail(
            `failed to set up container networking: driver failed programming external connectivity on endpoint ${container.name}: Bind for 0.0.0.0:${taken.host} failed: port is already allocated`,
            125,
        );
    }
    const files = viewFiles(state, container);
    const words = commandOf(container);
    if (!words.length) daemonFail('no command specified', 125);
    if (!isShellCommand(words) && !hasProgram(container, files, lineOf(state, container).split(' ')[0]))
        daemonFail(`failed to create task for container: exec: "${words[0]}": executable file not found in $PATH`, 127);
    container.outOfMemory = undefined;
    container.warming = undefined;
    const program = describeProgram(state, container);
    const trouble = findTrouble(state, container, program);
    if (trouble) {
        container.log += trouble.log;
        finish(container, trouble.code);
        return;
    }
    if (!program) {
        container.status = 'running';
        const {stdout, stderr, code} = runInside(state, container, toLine(words), runLine);
        container.log += stdout + stderr;
        finish(container, code);
        return;
    }
    const memoryMb = program.memoryMb ?? 40;
    if (container.memoryMb && memoryMb > container.memoryMb) {
        container.outOfMemory = true;
        finish(container, 137);
        return;
    }
    if (program.command.startsWith('postgres')) {
        const version = `${fullEnv(container).PGDATA}/PG_VERSION`;
        if (!files.has(version)) {
            saveFile(state, container, version, '18\n');
            container.log += 'PostgreSQL init process complete; ready for start up.\n';
            container.warming = true;
        }
        container.log += 'database system is ready to accept connections\n';
    }
    for (const [path, text] of Object.entries(program.writes ?? {}))
        if (!files.has(path)) saveFile(state, container, path, text);
    if (program.log) container.log += `${fill(program.log, {...container, env: fullEnv(container)})}\n`;
    if (program.exits === undefined) container.status = 'running';
    else finish(container, program.exits);
}

/** Killed at once, a program has no time to write down what it keeps in memory. */
export function kill(state: ShellState, container: Container) {
    if (container.lastSaved !== undefined) saveFile(state, container, redisFile, container.lastSaved ?? undefined);
    stop(container, 137);
}

export function stop(container: Container, code = 0) {
    container.lastSaved = undefined;
    container.status = 'exited';
    container.code = code;
    container.warming = undefined;
}

/** `healthy` when the check of the container passes; nothing without a check. */
export function healthOf(
    state: ShellState,
    container: Container,
    runLine: RunLine,
): 'healthy' | 'unhealthy' | 'starting' | undefined {
    const check = container.health ?? container.image.health;
    if (!check || check === 'NONE' || !isRunning(container)) return undefined;
    if (container.warming) return 'starting';
    // A look at the health must leave no traces in the log.
    const {log} = container;
    const {code} = runInside(state, container, check, runLine);
    container.log = log;
    return code === 0 ? 'healthy' : 'unhealthy';
}

/** The volume of an image or of a new name takes what the image holds in that folder. */
export function prepareVolume(state: ShellState, container: Container, {source, target}: Mount) {
    const {volumes} = state.docker;
    if (!volumes.has(source)) volumes.set(source, {files: new Map([['/', null]]), labels: {}});
    const {files} = volumes.get(source)!;
    if (files.size === 1) for (const [path, text] of cutTree(container.files, target)) files.set(path, text);
}
