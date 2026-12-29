/** Docker of the pretend terminal: images, containers, volumes and networks of the pretend computer. See Docs/ADR-021. */
import type {Call, Command} from '../command.ts';
import {ShellError, resolvePath, type ShellState} from '../computer.ts';
import {readArguments, type Arguments, type Spec} from './arguments.ts';
import {build} from './build.ts';
import {fullName} from './catalog.ts';
import {composeCommand} from './compose.ts';
import {
    commandOf,
    daemonFail,
    dockerFail,
    fullEnv,
    hasProgram,
    healthOf,
    isShellCommand,
    kill,
    runInside,
    saveFile,
    shortId,
    start,
    stop,
    toLine,
    userOf,
    viewFiles,
    workdirOf,
    type RunLine,
} from './container.ts';
import {
    createContainer,
    findContainer,
    readEnvFile,
    readLongMount,
    readMemory,
    readMount,
    readPort,
    removeContainer,
    usersOfVolume,
} from './create.ts';
import {findImage, nameImage, pullImage, pullLines, takeImage} from './images.ts';
import {inspect} from './inspect.ts';
import {builtInNetworks, sizeOf, type Container, type Image} from './model.ts';
import {showTable} from './table.ts';

export interface DockerCall extends Arguments {
    state: ShellState;
    call: Call;
    runLine: RunLine;
}

type DockerCommand = Spec & {run: (call: DockerCall) => string};

export const showSize = (sizeMb: number) =>
    sizeMb >= 1000
        ? `${(sizeMb / 1000).toFixed(2)}GB`
        : sizeMb >= 1
          ? `${Math.round(sizeMb)}MB`
          : sizeMb >= 0.001
            ? `${Math.round(sizeMb * 1000)}kB`
            : `${Math.round(sizeMb * 1e6)}B`;

const need = ({values}: DockerCall, usage: string, count = 1) => {
    if (values.length < count)
        dockerFail(
            `docker: '${usage.split(' [')[0].split(' <')[0]}' requires at least ${count} argument${count > 1 ? 's' : ''}\n\nUsage:  docker ${usage}`,
        );
};

export const showPorts = ({ports, image, status}: Container) =>
    status !== 'running'
        ? ''
        : [
              ...ports.map(({host, inside}) => `0.0.0.0:${host}->${inside}/tcp`),
              ...image.ports.filter(port => !ports.some(({inside}) => inside === port)).map(port => `${port}/tcp`),
          ].join(', ');

export function showStatus(state: ShellState, container: Container, runLine: RunLine): string {
    const {status, code} = container;
    if (status === 'created') return 'Created';
    if (status === 'exited') return `Exited (${code}) 5 seconds ago`;
    if (status === 'restarting') return `Restarting (${code}) 5 seconds ago`;
    if (status === 'paused') return 'Up 5 seconds (Paused)';
    const health = healthOf(state, container, runLine);
    return `Up 5 seconds${health ? ` (${health === 'starting' ? 'health: starting' : health})` : ''}`;
}

const runSpec: Spec = {
    usage: 'run [options] <image> [command]',
    flags: ['-d|--detach', '-i|--interactive', '-t|--tty', '--rm', '--init', '--read-only'],
    options: [
        '--name',
        '-p|--publish',
        '-e|--env',
        '--env-file',
        '-v|--volume',
        '--mount',
        '--network|--net',
        '--network-alias',
        '--restart',
        '-m|--memory',
        '--cpus',
        '-u|--user',
        '-w|--workdir',
        '--entrypoint',
        '--health-cmd',
        '--health-interval',
        '--health-retries',
        '--health-timeout',
        '-l|--label',
        '--platform',
        '--pull',
        '-h|--hostname',
    ],
    stops: true,
};

const isDialogue = (words: readonly string[]) =>
    /^(?:\/bin\/)?(?:sh|bash|ash)$/.test(words[0] ?? '') && words.length === 1;
const noDialogue = (example: string) =>
    new ShellError(
        'unsupported',
        `docker: a dialogue inside a container does not open in this terminal; pass a command instead: ${example}`,
    );

function readVariables(state: ShellState, {all}: Arguments): Record<string, string> {
    const env: Record<string, string> = {};
    for (const path of all('--env-file')) Object.assign(env, readEnvFile(state, path));
    for (const item of all('-e')) {
        const at = item.indexOf('=');
        // `-e NAME` without a value takes it from the terminal.
        if (at < 0) {
            const own = state.env.get(item);
            if (own?.exported) env[item] = own.value;
        } else env[item.slice(0, at)] = item.slice(at + 1);
    }
    return env;
}

function make(call: DockerCall): {container: Container; output: string} {
    const {state, values, get, all, has} = call;
    need(call, runSpec.usage);
    const [name, ...command] = values;
    const isHere = findImage(state, name) !== undefined;
    let output = '';
    const image = takeImage(state, name, reason =>
        dockerFail(
            `Unable to find image '${fullName(name)}' locally\ndocker: Error response from daemon: ${reason}\n\nRun 'docker run --help' for more information`,
            125,
        ),
    );
    if (!isHere) output = `Unable to find image '${fullName(name)}' locally\n${pullLines(name, image)}`;
    const memory = readMemory(get('-m'));
    const container = createContainer(state, {
        name: get('--name'),
        imageName: name,
        image,
        env: readVariables(state, call),
        ports: all('-p').map(text => readPort(state, text)),
        mounts: [
            ...all('-v').map(text => readMount(state, text)),
            ...all('--mount').map(text => readLongMount(state, text)),
        ],
        networks: get('--network') ? all('--network') : ['bridge'],
        aliases: all('--network-alias'),
        restart: get('--restart') ?? 'no',
        memoryMb: memory,
        user: get('-u'),
        workdir: get('-w'),
        entrypoint: get('--entrypoint') === undefined ? undefined : [get('--entrypoint')!],
        command: command.length ? command : undefined,
        health: get('--health-cmd'),
        autoRemove: has('--rm'),
        labels: {},
        terminal: has('-t'),
    });
    return {container, output};
}

function run(call: DockerCall): string {
    const {state, has, runLine, values} = call;
    if (has('--rm') && call.get('--restart'))
        dockerFail('docker: conflicting options: cannot specify both --restart and --rm', 125);
    const isWaiting = has('-i') && has('-t') && !has('-d');
    const image = values[0] ? findImage(state, values[0]) : undefined;
    if (isWaiting && isDialogue(values.length > 1 ? values.slice(1) : (image?.command ?? ['sh'])))
        throw noDialogue(`docker run --rm ${values[0]} ls /`);
    const {container, output} = make(call);
    const said = container.log.length;
    try {
        start(state, container, runLine);
    } catch (error) {
        if (container.autoRemove) removeContainer(state, container, true);
        if (error instanceof ShellError) throw new ShellError('docker', `docker: ${error.message}`, error.code);
        throw error;
    }
    if (has('-d')) return `${output}${container.id}\n`;
    let answer = output + container.log.slice(said);
    if (container.status === 'running') {
        // The terminal would stay busy with the log, so the learner is taken to have pressed Ctrl+C.
        stop(container);
        answer += '^C\n';
    }
    const {code} = container;
    if (container.autoRemove) removeContainer(state, container, true);
    state.code = code;
    return answer;
}

/** Runs an action for every named container; a mistake with one does not stop the others. */
function forEach({state, values}: DockerCall, act: (container: Container) => void): string {
    let output = '';
    for (const name of values) {
        try {
            const container = findContainer(state, name);
            act(container);
            output += `${name}\n`;
        } catch (error) {
            if (!(error instanceof ShellError)) throw error;
            state.stderr += `${error.message}\n`;
            state.problem = error.problem;
            state.code = 1;
        }
    }
    return output;
}

const listContainers: DockerCommand = {
    usage: 'ps [-a]',
    flags: ['-a|--all', '-q|--quiet', '-l|--latest', '--no-trunc'],
    options: ['-f|--filter', '-n|--last'],
    run: ({state, has, runLine, all}) => {
        const filters = all('-f').map(item => item.split('=', 2));
        const found = [...state.docker.containers]
            .reverse()
            .filter(
                ({status}) =>
                    has('-a') ||
                    has('-l') ||
                    filters.some(([key]) => key === 'status') ||
                    ['running', 'restarting', 'paused'].includes(status),
            )
            .filter(item =>
                filters.every(([key, value]) =>
                    key === 'status'
                        ? item.status === value
                        : key === 'name'
                          ? item.name.includes(value)
                          : key === 'network'
                            ? item.networks.includes(value)
                            : true,
                ),
            )
            .slice(0, has('-l') ? 1 : undefined);
        if (has('-q')) return found.map(({id}) => `${shortId(id)}\n`).join('');
        return showTable(
            ['CONTAINER ID', 'IMAGE', 'COMMAND', 'STATUS', 'PORTS', 'NAMES'],
            found.map(item => {
                const line = [
                    ...(item.entrypoint ?? item.image.entrypoint),
                    ...(item.command ?? (item.entrypoint ? [] : item.image.command)),
                ].join(' ');
                return [
                    shortId(item.id),
                    item.imageName,
                    `"${line.length > 20 ? `${line.slice(0, 19)}…` : line}"`,
                    showStatus(state, item, runLine),
                    showPorts(item),
                    item.name,
                ];
            }),
        );
    },
};

const listImages: DockerCommand = {
    usage: 'images',
    flags: ['-a|--all', '-q|--quiet'],
    options: ['-f|--filter'],
    run: ({state, has, values}) => {
        const found = [...state.docker.images].filter(
            ([name]) => !values[0] || name.split(':')[0] === values[0] || name === values[0],
        );
        if (has('-q')) return [...new Set(found.map(([, {id}]) => `${shortId(id)}\n`))].join('');
        return showTable(
            ['IMAGE', 'ID', 'DISK USAGE', 'EXTRA'],
            found
                .map(([name, image]) => [
                    name.startsWith('<none>') ? '<untagged>' : name,
                    shortId(image.id),
                    showSize(sizeOf(image)),
                    state.docker.containers.some(item => item.image.id === image.id) ? 'U' : '',
                ])
                .sort(([a], [b]) => (a < b ? -1 : 1)),
        );
    },
};

function removeImage({state, has}: DockerCall, name: string): string {
    const {images, containers} = state.docker;
    const image = findImage(state, name) ?? daemonFail(`No such image: ${fullName(name)}`);
    const names = [...images].filter(([, item]) => item === image).map(([item]) => item);
    const full = images.has(fullName(name)) ? fullName(name) : names[0];
    const user = containers.find(item => item.image.id === image.id);
    if (user && names.length === 1 && (user.status === 'running' || !has('-f'))) {
        daemonFail(
            `conflict: unable to delete ${name} (${user.status === 'running' ? 'cannot be forced' : 'must be forced'}) - container ${shortId(user.id)} is using its referenced image ${shortId(image.id)}`,
        );
    }
    images.delete(full);
    return `Untagged: ${full}\n${names.length === 1 ? `Deleted: sha256:${image.id}\n` : ''}`;
}

function pruneImages({state, has}: DockerCall): string {
    const {images, containers} = state.docker;
    const used = new Set(containers.map(item => item.image.id));
    const gone = [...images].filter(([name, {id}]) => (has('-a') || name.startsWith('<none>')) && !used.has(id));
    for (const [name] of gone) images.delete(name);
    return `${gone.map(([, {id}]) => `deleted: sha256:${id}\n`).join('')}Total reclaimed space: ${showSize(gone.reduce((sum, [, image]) => sum + (sizeOf(image) - image.layers[0].sizeMb), 0))}\n`;
}

const history = (image: Image) =>
    showTable(
        ['CREATED BY', 'SIZE'],
        [...image.layers]
            .reverse()
            .map(({step, sizeMb}) => [
                step.length > 60 ? `${step.slice(0, 59)}…` : step,
                sizeMb ? showSize(sizeMb) : '0B',
            ]),
    );

function push({state, values}: DockerCall): string {
    const {images, registry, accounts} = state.docker;
    const full = fullName(values[0]);
    const image =
        images.get(full) ??
        dockerFail(`An image does not exist locally with the tag: ${full.slice(0, full.lastIndexOf(':'))}`);
    const [first, second] = full.split('/');
    const host = second && /[.:]/.test(first) ? first : 'docker.io';
    if (!second)
        dockerFail(
            `The push refers to repository [docker.io/library/${full.split(':')[0]}]\npush access denied, repository does not exist or may require authorization: server message: insufficient_scope: authorization failed`,
        );
    if (!accounts.has(host))
        dockerFail(
            `The push refers to repository [${full.slice(0, full.lastIndexOf(':'))}]\nerror from registry: unauthorized: authentication required. Run 'docker login${host === 'docker.io' ? '' : ` ${host}`}'`,
        );
    registry.set(full, image);
    return `The push refers to repository [${full.slice(0, full.lastIndexOf(':'))}]\n${full.slice(full.lastIndexOf(':') + 1)}: digest: sha256:${shortId(image.id)} size: ${image.layers.length * 412}\n`;
}

function login({state, values, get, has, call}: DockerCall): string {
    const host = values[0] ?? 'docker.io';
    if (!get('-u'))
        dockerFail('Error: Cannot perform an interactive login from a non TTY device: pass -u and --password-stdin');
    if (get('-p')) dockerFail('This terminal refuses -p: the password would stay in the history. Use --password-stdin');
    if (!has('--password-stdin'))
        dockerFail('Password: a dialogue does not work here; pass the token with --password-stdin');
    if (!call.stdin?.trim()) dockerFail('Error: password is empty');
    state.docker.accounts.add(host);
    return 'Login Succeeded\n';
}

function copy({state, values}: DockerCall): string {
    const [from, to] = values.map(text => /^([\w.-]{2,}):(\/.*)$/.exec(text));
    if (!from === !to) dockerFail('docker cp: one of the paths must be in a container: web:/app/log.txt');
    const container = findContainer(state, (from ?? to)![1]);
    const inside = (from ?? to)![2];
    const outside = resolvePath(state, from ? values[1] : values[0]);
    const files = viewFiles(state, container);
    const source = from ? files : state.files;
    const path = from ? inside : outside;
    const text = source.get(path);
    if (text === undefined)
        daemonFail(
            from
                ? `Could not find the file ${inside} in container ${container.name}`
                : `lstat ${outside}: no such file or directory`,
        );
    const target = from ? outside : inside;
    const place =
        (from ? state.files : files).get(target) === null
            ? `${target}/${path.slice(path.lastIndexOf('/') + 1)}`
            : target;
    for (const [item, value] of source) {
        if (item !== path && !item.startsWith(`${path}/`)) continue;
        const next = place + item.slice(path.length);
        if (from) {
            state.files.set(next, value);
            state.access.set(next, {owner: state.user, mode: value === null ? 0o755 : 0o644});
        } else saveFile(state, container, next, value);
    }
    return `Successfully copied ${showSize(Math.max((text?.length ?? 0) / 1e6, 0.002))} to ${values[1]}\n`;
}

function exec(call: DockerCall): string {
    const {state, values, get, has, runLine} = call;
    need(call, 'exec [options] <container> <command>', 2);
    const [name, ...words] = values;
    const container = findContainer(state, name);
    if (container.status !== 'running') daemonFail(`container ${shortId(container.id)} is not running`);
    if (!isShellCommand(words) && !hasProgram(container, viewFiles(state, container), words[0]))
        dockerFail(
            `OCI runtime exec failed: exec failed: unable to start container process: exec: "${words[0]}": executable file not found in $PATH`,
            127,
        );
    if (isDialogue(words) || (/^(?:psql|redis-cli)$/.test(words[0]) && has('-t') && words.length === 1))
        throw noDialogue(`docker exec ${name} ls`);
    const {stdout, stderr, code, problem} = runInside(state, container, toLine(words), runLine, {
        user: get('-u') ?? userOf(container),
        env: readVariables(state, call),
        workdir: get('-w') ?? workdirOf(container),
    });
    state.stderr += stderr;
    if (problem) state.problem = problem === 'unknown-command' ? 'docker' : problem;
    state.code = code;
    return stdout;
}

const act = (
    usage: string,
    change: (call: DockerCall, container: Container) => void,
    extra: Partial<Spec> = {},
): DockerCommand => ({
    usage,
    ...extra,
    run: call => {
        need(call, usage);
        return forEach(call, container => change(call, container));
    },
});

const remove = ({state, has}: DockerCall, container: Container) => {
    if (container.status === 'running' && !has('-f'))
        daemonFail(
            `cannot remove container "${container.name}": container is running: stop the container before removing or force remove`,
        );
    if (container.status === 'running') kill(state, container);
    removeContainer(state, container, has('-v'));
};

const isLazy = ({status}: Container) => !['running', 'restarting', 'paused'].includes(status);

function pruneContainers({state}: DockerCall): string {
    const gone = state.docker.containers.filter(isLazy);
    for (const container of gone) removeContainer(state, container);
    return gone.length ? `Deleted Containers:\n${gone.map(({id}) => `${id}\n`).join('')}` : '';
}

function pruneVolumes({state, has}: DockerCall): string {
    const gone = [...state.docker.volumes.keys()].filter(
        name => !usersOfVolume(state, name).length && (has('-a') || /^[0-9a-f]{64}$/.test(name)),
    );
    for (const name of gone) state.docker.volumes.delete(name);
    return gone.length ? `Deleted Volumes:\n${gone.map(name => `${name}\n`).join('')}` : '';
}

function pruneNetworks({state}: DockerCall): string {
    const {networks, containers} = state.docker;
    const gone = [...networks.keys()].filter(
        name => !builtInNetworks.includes(name) && !containers.some(item => item.networks.includes(name)),
    );
    for (const name of gone) networks.delete(name);
    return gone.length ? `Deleted Networks:\n${gone.map(name => `${name}\n`).join('')}` : '';
}

const commands: Record<string, DockerCommand> = {
    run: {...runSpec, run},
    create: {
        ...runSpec,
        usage: 'create [options] <image> [command]',
        run: call => {
            const {container, output} = make(call);
            return `${output}${container.id}\n`;
        },
    },
    ps: listContainers,
    logs: {
        usage: 'logs [--tail n] <container>',
        flags: ['-f|--follow', '-t|--timestamps'],
        options: ['-n|--tail', '--since'],
        run: call => {
            need(call, 'logs [--tail n] <container>');
            const {log} = findContainer(call.state, call.values[0]);
            const count = Number(call.get('-n') ?? Infinity);
            return Number.isFinite(count)
                ? log
                      .split('\n')
                      .slice(0, -1)
                      .slice(-count)
                      .map(line => `${line}\n`)
                      .join('')
                : log;
        },
    },
    stop: act(
        'stop <container>',
        (_, container) => {
            if (!isLazy(container)) stop(container);
        },
        {options: ['-t|--time']},
    ),
    kill: act('kill <container>', ({state}, container) => {
        if (container.status !== 'running')
            daemonFail(`cannot kill container: ${container.name}: container ${shortId(container.id)} is not running`);
        kill(state, container);
    }),
    start: act(
        'start <container>',
        ({state, runLine}, container) => {
            if (container.status !== 'running') start(state, container, runLine);
        },
        {flags: ['-a|--attach']},
    ),
    restart: act('restart <container>', ({state, runLine}, container) => {
        stop(container);
        start(state, container, runLine);
    }),
    rm: act('rm [-f] <container>', remove, {flags: ['-f|--force', '-v|--volumes']}),
    exec: {
        usage: 'exec [options] <container> <command>',
        flags: ['-i|--interactive', '-t|--tty', '-d|--detach'],
        options: ['-u|--user', '-e|--env', '-w|--workdir', '--env-file'],
        stops: true,
        run: exec,
    },
    inspect: {
        usage: 'inspect [-f template] <name>',
        options: ['-f|--format', '--type'],
        run: call => {
            need(call, 'inspect [-f template] <name>');
            return inspect(call.state, call.values, call.get('-f'), call.runLine);
        },
    },
    stats: {
        usage: 'stats --no-stream',
        flags: ['--no-stream', '-a|--all'],
        run: ({state}) =>
            showTable(
                ['NAME', 'CPU %', 'MEM USAGE / LIMIT'],
                state.docker.containers
                    .filter(({status}) => status === 'running')
                    .map(item => [
                        item.name,
                        '0.12%',
                        `${memoryOf(state, item)}MiB / ${item.memoryMb ? `${item.memoryMb}MiB` : '7.6GiB'}`,
                    ]),
            ),
    },
    top: {
        usage: 'top <container>',
        run: call => {
            const container = findContainer(call.state, call.values[0] ?? '');
            return showTable(['UID', 'PID', 'CMD'], [[userOf(container), '1', commandOf(container).join(' ')]]);
        },
    },
    cp: {usage: 'cp <container>:<path> <path>', run: copy},
    images: listImages,
    pull: {
        usage: 'pull <image>',
        options: ['--platform'],
        run: call => {
            need(call, 'pull <image>');
            const isHere = call.state.docker.images.has(fullName(call.values[0]));
            const image = pullImage(call.state, call.values[0]);
            return isHere
                ? `Status: Image is up to date for ${fullName(call.values[0])}\n`
                : pullLines(call.values[0], image);
        },
    },
    push: {
        usage: 'push <image>',
        run: call => {
            need(call, 'push <image>');
            return push(call);
        },
    },
    login: {
        usage: 'login [server] -u <name> --password-stdin',
        flags: ['--password-stdin'],
        options: ['-u|--username', '-p|--password'],
        run: login,
    },
    logout: {
        usage: 'logout [server]',
        run: ({state, values}) => {
            state.docker.accounts.delete(values[0] ?? 'docker.io');
            return `Removing login credentials for ${values[0] ?? 'https://index.docker.io/v1/'}\n`;
        },
    },
    tag: {
        usage: 'tag <image> <new name>',
        run: call => {
            need(call, 'tag <image> <new name>', 2);
            const image =
                findImage(call.state, call.values[0]) ?? daemonFail(`No such image: ${fullName(call.values[0])}`);
            nameImage(call.state, call.values[1], image);
            return '';
        },
    },
    build: {
        usage: 'build -t <name> .',
        flags: ['--no-cache', '--pull', '-q|--quiet', '--load', '--push'],
        options: ['-t|--tag', '-f|--file', '--target', '--build-arg', '--platform', '--progress', '--secret'],
        run: call => {
            const {state, values, get, all, has, runLine} = call;
            if (!values.length)
                dockerFail("docker: 'docker buildx build' requires 1 argument\n\nUsage:  docker build -t <name> .");
            const folder = resolvePath(state, values[0]);
            if (state.files.get(folder) !== null)
                dockerFail(`ERROR: failed to build: unable to prepare context: path "${values[0]}" not found`);
            const args = Object.fromEntries(
                all('--build-arg').map(item => [
                    item.split('=', 1)[0],
                    item.includes('=') ? item.slice(item.indexOf('=') + 1) : (state.env.get(item)?.value ?? ''),
                ]),
            );
            const file = get('-f');
            const {image, output} = build(
                state,
                {
                    folder,
                    dockerfile: file && resolvePath(state, file),
                    target: get('--target'),
                    args,
                    noCache: has('--no-cache'),
                },
                runLine,
            );
            const names = all('-t');
            for (const name of names) nameImage(state, name, image);
            if (!names.length) state.docker.images.set(`<none>:${image.id}`, image);
            return has('-q')
                ? `sha256:${image.id}\n`
                : `${output}${names.map(name => ` => naming to docker.io/${name.includes('/') ? '' : 'library/'}${fullName(name)}\n`).join('')}`;
        },
    },
    rmi: {
        usage: 'rmi <image>',
        flags: ['-f|--force'],
        run: call => {
            need(call, 'rmi <image>');
            return call.values.map(name => removeImage(call, name)).join('');
        },
    },
    history: {
        usage: 'history <image>',
        flags: ['--no-trunc'],
        run: call => {
            need(call, 'history <image>');
            return history(
                findImage(call.state, call.values[0]) ?? daemonFail(`No such image: ${fullName(call.values[0])}`),
            );
        },
    },
    version: {usage: 'version', run: () => 'Docker version 29.1.3 (pretend)\n'},
};

const memoryOf = (state: ShellState, container: Container) =>
    state.setup.docker?.programs?.find(({command}) => command === commandOf(container).join(' '))?.memoryMb ??
    (fullEnv(container).PGDATA ? 60 : 12);

const network = (name: string) => (state: ShellState) =>
    state.docker.networks.get(name) ?? daemonFail(`network ${name} not found`);

/** `docker volume create`, `docker network ls` and the like. */
const groups: Record<string, Record<string, DockerCommand>> = {
    container: {
        ls: listContainers,
        list: listContainers,
        prune: {usage: 'container prune -f', flags: ['-f|--force'], run: pruneContainers},
        ...Object.fromEntries(
            [
                'run',
                'create',
                'logs',
                'stop',
                'start',
                'restart',
                'kill',
                'rm',
                'exec',
                'inspect',
                'stats',
                'top',
                'cp',
            ].map(name => [name, commands[name]]),
        ),
    },
    image: {
        ls: listImages,
        list: listImages,
        rm: commands.rmi,
        prune: {usage: 'image prune [-a]', flags: ['-a|--all', '-f|--force'], run: pruneImages},
        ...Object.fromEntries(
            ['build', 'pull', 'push', 'tag', 'history', 'inspect'].map(name => [name, commands[name]]),
        ),
    },
    volume: {
        create: {
            usage: 'volume create <name>',
            run: ({state, values}) => {
                const name = values[0] ?? 'data';
                if (!state.docker.volumes.has(name))
                    state.docker.volumes.set(name, {files: new Map([['/', null]]), labels: {}});
                return `${name}\n`;
            },
        },
        ls: {
            usage: 'volume ls',
            flags: ['-q|--quiet'],
            run: ({state, has}) =>
                has('-q')
                    ? [...state.docker.volumes.keys()].map(name => `${name}\n`).join('')
                    : showTable(
                          ['DRIVER', 'VOLUME NAME'],
                          [...state.docker.volumes.keys()].sort().map(name => ['local', name]),
                      ),
        },
        rm: {
            usage: 'volume rm <name>',
            flags: ['-f|--force'],
            run: call => {
                need(call, 'volume rm <name>');
                const {state, values} = call;
                for (const name of values) {
                    if (!state.docker.volumes.has(name)) daemonFail(`get ${name}: no such volume`);
                    const [user] = usersOfVolume(state, name);
                    if (user) daemonFail(`remove ${name}: volume is in use - [${shortId(user.id)}]`);
                    state.docker.volumes.delete(name);
                }
                return values.map(name => `${name}\n`).join('');
            },
        },
        inspect: commands.inspect,
        prune: {usage: 'volume prune [-a]', flags: ['-a|--all', '-f|--force'], run: pruneVolumes},
    },
    network: {
        create: {
            usage: 'network create <name>',
            options: ['-d|--driver', '--subnet'],
            run: call => {
                need(call, 'network create <name>');
                const {state, values} = call;
                if (state.docker.networks.has(values[0])) daemonFail(`network with name ${values[0]} already exists`);
                state.docker.networks.set(values[0], {labels: {}});
                return `${values[0]}\n`;
            },
        },
        ls: {
            usage: 'network ls',
            run: ({state}) =>
                showTable(
                    ['NAME', 'DRIVER', 'SCOPE'],
                    [...state.docker.networks.keys()].map(name => [
                        name,
                        name === 'host' ? 'host' : name === 'none' ? 'null' : 'bridge',
                        'local',
                    ]),
                ),
        },
        rm: {
            usage: 'network rm <name>',
            run: call => {
                need(call, 'network rm <name>');
                const {state, values} = call;
                for (const name of values) {
                    network(name)(state);
                    if (builtInNetworks.includes(name))
                        daemonFail(`${name} is a pre-defined network and cannot be removed`);
                    if (state.docker.containers.some(item => item.networks.includes(name) && !isLazy(item)))
                        daemonFail(`error while removing network: network ${name} has active endpoints`);
                    state.docker.networks.delete(name);
                }
                return values.map(name => `${name}\n`).join('');
            },
        },
        connect: {
            usage: 'network connect <network> <container>',
            options: ['--alias'],
            run: call => {
                need(call, 'network connect <network> <container>', 2);
                const {state, values, all} = call;
                network(values[0])(state);
                const container = findContainer(state, values[1]);
                container.networks = [...new Set([...container.networks, values[0]])];
                container.aliases = [...container.aliases, ...all('--alias')];
                return '';
            },
        },
        disconnect: {
            usage: 'network disconnect <network> <container>',
            run: call => {
                need(call, 'network disconnect <network> <container>', 2);
                const container = findContainer(call.state, call.values[1]);
                container.networks = container.networks.filter(name => name !== call.values[0]);
                return '';
            },
        },
        inspect: commands.inspect,
        prune: {usage: 'network prune', flags: ['-f|--force'], run: pruneNetworks},
    },
    system: {
        df: {
            usage: 'system df',
            run: ({state}) => {
                const {images, containers, volumes, cache} = state.docker;
                const unique = [...new Set(images.values())];
                const used = new Set(containers.map(item => item.image.id));
                return showTable(
                    ['TYPE', 'TOTAL', 'ACTIVE', 'SIZE'],
                    [
                        [
                            'Images',
                            String(unique.length),
                            String(unique.filter(({id}) => used.has(id)).length),
                            showSize(unique.reduce((sum, item) => sum + sizeOf(item), 0)),
                        ],
                        [
                            'Containers',
                            String(containers.length),
                            String(containers.filter(item => !isLazy(item)).length),
                            '0B',
                        ],
                        [
                            'Local Volumes',
                            String(volumes.size),
                            String([...volumes.keys()].filter(name => usersOfVolume(state, name).length).length),
                            '0B',
                        ],
                        [
                            'Build Cache',
                            String(cache.size),
                            '0',
                            showSize([...cache.values()].reduce((sum, item) => sum + item.layers.at(-1)!.sizeMb, 0)),
                        ],
                    ],
                );
            },
        },
        prune: {
            usage: 'system prune [-a] [--volumes]',
            flags: ['-a|--all', '-f|--force', '--volumes'],
            run: call => {
                const output =
                    pruneContainers(call) + pruneNetworks(call) + (call.has('--volumes') ? pruneVolumes(call) : '');
                const images = pruneImages(call);
                call.state.docker.cache.clear();
                return output + images;
            },
        },
    },
};

const lines = (list: Record<string, DockerCommand>) =>
    Object.values(list)
        .map(({usage}) => `  ${usage}\n`)
        .join('');

function find(words: readonly string[]): {command: DockerCommand; name: string; rest: readonly string[]} {
    const [name, action, ...rest] = words;
    if (Object.hasOwn(groups, name)) {
        const group = groups[name];
        if (action === undefined || !Object.hasOwn(group, action))
            dockerFail(`Usage:  docker ${name} COMMAND\n\nCommands:\n${lines(group)}`);
        return {command: group[action], name: `${name} ${action}`, rest};
    }
    if (!Object.hasOwn(commands, name))
        dockerFail(`docker: unknown command: docker ${name}\n\nRun 'docker --help' for more information`);
    return {command: commands[name], name, rest: words.slice(1)};
}

/** Containers with a restart policy try again while the learner types the next command. */
function passTime(state: ShellState, runLine: RunLine) {
    for (const container of state.docker.containers) {
        container.warming = undefined;
        if (container.status === 'restarting') start(state, container, runLine);
    }
}

export const createDockerCommand = (runLine: RunLine): Command => ({
    names: ['docker', 'docker-compose'],
    usage: 'docker <command>',
    raw: true,
    run: call => {
        const {state} = call;
        const words = call.name.toLowerCase() === 'docker' ? call.values : ['compose', ...call.values];
        if (state.guest) throw new ShellError('unknown-command', 'sh: docker: not found', 127);
        passTime(state, runLine);
        if (!words.length || words[0] === 'help' || words[0] === '--help')
            return `Usage:  docker COMMAND\n\nCommands:\n${lines(commands)}  compose <command>\n${Object.keys(groups)
                .map(name => `  ${name} <command>\n`)
                .join('')}`;
        if (/^(?:-v|--version)$/.test(words[0])) return 'Docker version 29.1.3, build pretend\n';
        if (words[0] === 'compose') return composeCommand({state, runLine}, words.slice(1));
        const {command, name, rest} = find(words);
        if (rest[0] === '--help') return `Usage:  docker ${command.usage}\n`;
        return command.run({...readArguments(name, command, rest), state, call, runLine});
    },
});
