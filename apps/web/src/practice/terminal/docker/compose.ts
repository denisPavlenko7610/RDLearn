/** Docker Compose: reads compose.yaml and brings the containers to what it describes. */
import {baseName, resolvePath, type ShellState} from '../computer.ts';
import {hash} from '../git/repository.ts';
import {YamlError, isMap, parseYaml, type YamlMap, type YamlValue} from '../yaml.ts';
import {readArguments, type Arguments, type Spec} from './arguments.ts';
import {build} from './build.ts';
import {
    dockerFail,
    hasProgram,
    healthOf,
    isShellCommand,
    runInside,
    start,
    stop,
    toLine,
    viewFiles,
    type RunLine,
} from './container.ts';
import {createContainer, readEnvFile, readMemory, readMount, readPort, removeContainer} from './create.ts';
import {showPorts, showStatus} from './docker.ts';
import {findImage, nameImage, takeImage} from './images.ts';
import type {Container, ContainerOptions} from './model.ts';
import {showTable} from './table.ts';

interface Context {
    state: ShellState;
    runLine: RunLine;
}

interface Service {
    name: string;
    image?: string;
    build?: {folder: string; dockerfile?: string; target?: string; args: Record<string, string>};
    containerName: string;
    dependsOn: Record<string, string>;
    options: ContainerOptions;
    /** Changes when the description changes: then the container is made anew. */
    key: string;
}

interface Project {
    name: string;
    folder: string;
    services: Service[];
    volumes: string[];
    networks: string[];
}

const fileNames = ['compose.yaml', 'compose.yml', 'docker-compose.yaml', 'docker-compose.yml'];
const serviceKeys = [
    'image',
    'build',
    'ports',
    'environment',
    'env_file',
    'volumes',
    'depends_on',
    'networks',
    'command',
    'entrypoint',
    'restart',
    'container_name',
    'healthcheck',
    'user',
    'working_dir',
    'mem_limit',
    'deploy',
    'profiles',
    'init',
    'expose',
    'labels',
    'develop',
    'read_only',
    'stop_grace_period',
    'secrets',
    'configs',
];

const asList = (value: YamlValue | undefined): string[] =>
    value === undefined || value === null
        ? []
        : Array.isArray(value)
          ? value.map(String)
          : isMap(value)
            ? Object.keys(value)
            : [String(value)];

function asVariables(value: YamlValue | undefined): Record<string, string> {
    if (isMap(value))
        return Object.fromEntries(
            Object.entries(value).map(([name, item]) => [name, item === null ? '' : String(item)]),
        );
    return Object.fromEntries(
        asList(value).map(item => [item.split('=', 1)[0], item.includes('=') ? item.slice(item.indexOf('=') + 1) : '']),
    );
}

const splitLine = (text: string) =>
    [...text.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map(match => match[1] ?? match[2] ?? match[3]);
const asWords = (value: YamlValue | undefined) =>
    value === undefined || value === null
        ? undefined
        : Array.isArray(value)
          ? value.map(String)
          : splitLine(String(value));

/** Puts `${NAME}`, `${NAME:-default}` and `${NAME:?message}` in place; `$$` is one dollar. */
function substitute(text: string, variables: Record<string, string>): string {
    return text.replace(
        /\$\$|\$\{(\w+)(?:(:?[-?])([^}]*))?\}|\$(\w+)/g,
        (whole, name?: string, mark?: string, extra = '', bare?: string) => {
            if (whole === '$$') return '$';
            const value = variables[name ?? bare!];
            if (value !== undefined && (value || !mark?.startsWith(':'))) return value;
            if (mark?.endsWith('?'))
                dockerFail(`error while interpolating: required variable ${name} is missing a value: ${extra}`);
            return mark?.endsWith('-') ? extra : '';
        },
    );
}

function readService(
    context: Context,
    project: {name: string; folder: string; networks: YamlMap; volumes: YamlMap},
    name: string,
    value: YamlValue,
): Service {
    const {state} = context;
    if (!isMap(value)) return dockerFail(`validating compose.yaml: services.${name} must be a mapping`);
    const unknown = Object.keys(value).find(key => !serviceKeys.includes(key) && !key.startsWith('x-'));
    if (unknown) dockerFail(`validating compose.yaml: services.${name} additional properties '${unknown}' not allowed`);
    if (!value.image && !value.build)
        dockerFail(`service "${name}" has neither an image nor a build context specified: invalid compose project`);
    const {folder} = project;
    const source = isMap(value.build) ? value.build : value.build ? {context: value.build} : undefined;
    const networks = value.networks ? asList(value.networks) : ['default'];
    for (const network of networks) {
        if (network !== 'default' && !Object.hasOwn(project.networks, network))
            dockerFail(`service "${name}" refers to undefined network ${network}: invalid compose project`);
    }
    const mounts = asList(value.volumes).map(text => {
        const mount = readMount(state, text, folder);
        if (mount.kind === 'bind' || !text.includes(':')) return mount;
        if (!Object.hasOwn(project.volumes, mount.source))
            dockerFail(`service "${name}" refers to undefined volume ${mount.source}: invalid compose project`);
        return {...mount, source: nameOf(project, 'volume', mount.source)};
    });
    const check = isMap(value.healthcheck) ? value.healthcheck : undefined;
    const test = check?.test;
    const health = Array.isArray(test)
        ? test[0] === 'NONE'
            ? 'NONE'
            : toLine(test[0] === 'CMD-SHELL' ? ['sh', '-c', String(test[1])] : test.slice(1).map(String))
        : test
          ? String(test)
          : undefined;
    const limits =
        isMap(value.deploy) && isMap(value.deploy.resources) && isMap(value.deploy.resources.limits)
            ? value.deploy.resources.limits
            : undefined;
    const env: Record<string, string> = {};
    for (const path of asList(value.env_file)) Object.assign(env, readEnvFile(state, path, folder));
    Object.assign(env, asVariables(value.environment));
    const memory = value.mem_limit ?? limits?.memory;
    return {
        name,
        image: value.image ? String(value.image) : undefined,
        build: source && {
            folder: resolvePath({...state, cwd: folder}, String(source.context ?? '.')),
            dockerfile: source.dockerfile ? String(source.dockerfile) : undefined,
            target: source.target ? String(source.target) : undefined,
            args: asVariables(source.args),
        },
        containerName: value.container_name ? String(value.container_name) : `${project.name}-${name}-1`,
        dependsOn: isMap(value.depends_on)
            ? Object.fromEntries(
                  Object.entries(value.depends_on).map(([key, item]) => [
                      key,
                      isMap(item) ? String(item.condition ?? 'service_started') : 'service_started',
                  ]),
              )
            : Object.fromEntries(asList(value.depends_on).map(item => [item, 'service_started'])),
        options: {
            env,
            ports: asList(value.ports).map(text => readPort(state, text)),
            mounts,
            networks: networks.map(network => nameOf(project, 'network', network)),
            aliases: [name],
            restart: value.restart === undefined || value.restart === false ? 'no' : String(value.restart),
            memoryMb: memory ? readMemory(String(memory)) : undefined,
            user: value.user ? String(value.user) : undefined,
            workdir: value.working_dir ? String(value.working_dir) : undefined,
            entrypoint: asWords(value.entrypoint),
            command: asWords(value.command),
            health,
            autoRemove: false,
            labels: {project: project.name, service: name},
        },
        key: hash(JSON.stringify(value) + JSON.stringify(env)),
    };
}

const nameOf = (
    {name, networks, volumes}: {name: string; networks: YamlMap; volumes: YamlMap},
    kind: 'network' | 'volume',
    item: string,
) => {
    const own = (kind === 'network' ? networks : volumes)[item];
    if (isMap(own) && own.name) return String(own.name);
    return isMap(own) && own.external ? item : `${name}_${item}`;
};

function readProject(context: Context, {get}: Arguments): Project {
    const {state} = context;
    const given = get('-f');
    const path = given
        ? resolvePath(state, given)
        : fileNames.map(name => resolvePath(state, name)).find(name => state.files.has(name));
    const text = path && state.files.get(path);
    if (typeof text !== 'string')
        return dockerFail(
            given ? `open ${given}: no such file or directory` : 'no configuration file provided: not found',
        );
    const folder = path!.slice(0, path!.lastIndexOf('/')) || '/';
    const exported = Object.fromEntries(
        [...state.env].filter(([, {exported: isOut}]) => isOut).map(([name, {value}]) => [name, value]),
    );
    const variables = {...(state.files.has(`${folder}/.env`) ? readEnvFile(state, '.env', folder) : {}), ...exported};
    let source: YamlValue;
    try {
        source = parseYaml(substitute(text, variables));
    } catch (error) {
        if (error instanceof YamlError) return dockerFail(`failed to parse ${path}: ${error.message}`);
        throw error;
    }
    if (!isMap(source) || !isMap(source.services)) return dockerFail(`validating ${path}: services must be a mapping`);
    const wrong = Object.keys(source).find(
        key =>
            !['services', 'volumes', 'networks', 'name', 'version', 'secrets', 'configs'].includes(key) &&
            !key.startsWith('x-'),
    );
    if (wrong) dockerFail(`validating ${path}: additional properties '${wrong}' not allowed`);
    const name =
        get('-p') ??
        (source.name
            ? String(source.name)
            : baseName(folder)
                  .toLowerCase()
                  .replace(/[^a-z0-9_-]/g, ''));
    const parts = {
        name,
        folder,
        networks: isMap(source.networks) ? source.networks : {},
        volumes: isMap(source.volumes) ? source.volumes : {},
    };
    const services = Object.entries(source.services).map(([key, value]) => readService(context, parts, key, value));
    for (const service of services)
        for (const other of Object.keys(service.dependsOn))
            if (!services.some(item => item.name === other))
                dockerFail(
                    `service "${service.name}" depends on undefined service "${other}": invalid compose project`,
                );
    return {
        name,
        folder,
        services: sortServices(services),
        volumes: Object.keys(parts.volumes).map(item => nameOf(parts, 'volume', item)),
        networks: [...new Set(services.flatMap(({options}) => options.networks))],
    };
}

/** Those that others wait for come first. */
function sortServices(services: Service[]): Service[] {
    const sorted: Service[] = [];
    const visit = (service: Service, way: string[]) => {
        if (sorted.includes(service)) return;
        if (way.includes(service.name)) dockerFail(`dependency cycle detected: ${[...way, service.name].join(' -> ')}`);
        for (const name of Object.keys(service.dependsOn))
            visit(
                services.find(item => item.name === name)!,
                [...way, service.name],
            );
        sorted.push(service);
    };
    for (const service of services) visit(service, []);
    return sorted;
}

const containersOf = (state: ShellState, {name}: Project) =>
    state.docker.containers.filter(({labels}) => labels.project === name);
const containerOf = (state: ShellState, project: Project, service: string) =>
    containersOf(state, project).find(({labels}) => labels.service === service);
const imageNameOf = (project: Project, service: Service) => service.image ?? `${project.name}-${service.name}`;

function buildService({state, runLine}: Context, project: Project, service: Service, noCache = false): string {
    const {image, output} = build(state, {...service.build!, noCache}, runLine);
    nameImage(state, imageNameOf(project, service), image);
    return `${output} ✔ Image ${imageNameOf(project, service)} Built\n`;
}

/** Waits for the services this one depends on, as `condition` says. */
function waitFor({state, runLine}: Context, project: Project, service: Service) {
    for (const [name, condition] of Object.entries(service.dependsOn)) {
        const container = containerOf(state, project, name)!;
        if (condition === 'service_completed_successfully' && (container.status !== 'exited' || container.code !== 0))
            dockerFail(`service "${name}" didn't complete successfully: exit ${container.code}`);
        if (condition !== 'service_healthy') continue;
        container.warming = undefined;
        const health = healthOf(state, container, runLine);
        if (!health)
            dockerFail(
                container.status === 'running'
                    ? `dependency failed to start: container ${container.name} has no healthcheck configured`
                    : `dependency failed to start: container ${container.name} exited (${container.code})`,
            );
        if (health !== 'healthy') dockerFail(`dependency failed to start: container ${container.name} is unhealthy`);
    }
}

function up(context: Context, project: Project, {values, has}: Arguments): string {
    const {state, runLine} = context;
    const {docker} = state;
    let output = '';
    const wanted = new Set<string>();
    const want = (name: string) => {
        const service = project.services.find(item => item.name === name) ?? dockerFail(`no such service: ${name}`);
        for (const other of Object.keys(service.dependsOn)) want(other);
        wanted.add(name);
    };
    for (const name of values.length ? values : project.services.map(item => item.name)) want(name);
    const services = project.services.filter(item => wanted.has(item.name));
    for (const service of services) {
        const name = imageNameOf(project, service);
        if (service.build && (has('--build') || !findImage(state, name)))
            output += buildService(context, project, service);
        else if (!findImage(state, name)) {
            takeImage(state, name, reason => dockerFail(`Error response from daemon: ${reason}`));
            output += ` ✔ Image ${name} Pulled\n`;
        }
    }
    for (const name of project.networks)
        if (!docker.networks.has(name)) {
            docker.networks.set(name, {labels: {project: project.name}});
            output += ` ✔ Network ${name} Created\n`;
        }
    const used = new Set(services.flatMap(({options}) => options.mounts.map(({source}) => source)));
    for (const name of project.volumes)
        if (used.has(name) && !docker.volumes.has(name)) {
            docker.volumes.set(name, {files: new Map([['/', null]]), labels: {project: project.name}});
            output += ` ✔ Volume ${name} Created\n`;
        }
    const started: Container[] = [];
    try {
        for (const service of services) {
            const image = findImage(state, imageNameOf(project, service))!;
            const before = containerOf(state, project, service.name);
            waitFor(context, project, service);
            const isSame =
                before?.labels.key === service.key && before.image.id === image.id && !has('--force-recreate');
            if (before && isSame && before.status === 'running') {
                output += ` ✔ Container ${before.name} Running\n`;
                continue;
            }
            if (before && !isSame) removeContainer(state, before);
            const container =
                before && isSame
                    ? before
                    : createContainer(state, {
                          ...service.options,
                          name: service.containerName,
                          imageName: imageNameOf(project, service),
                          image,
                          labels: {...service.options.labels, key: service.key},
                      });
            start(state, container, runLine);
            started.push(container);
            output += ` ✔ Container ${container.name} ${before && !isSame ? 'Recreated' : 'Started'}\n`;
        }
    } catch (error) {
        state.stderr += output;
        throw error;
    }
    if (has('-d') || has('--wait')) return output;
    // Without -d the terminal shows the logs until Ctrl+C.
    output += started
        .map(item =>
            item.log
                .split('\n')
                .filter(Boolean)
                .map(line => `${item.labels.service}-1  | ${line}\n`)
                .join(''),
        )
        .join('');
    for (const container of started) if (container.status === 'running') stop(container);
    return `${output}^C\n`;
}

function down({state}: Context, project: Project, {has}: Arguments): string {
    const {docker} = state;
    let output = '';
    for (const container of containersOf(state, project).reverse()) {
        removeContainer(state, container, has('-v'));
        output += ` ✔ Container ${container.name} Removed\n`;
    }
    for (const name of project.networks)
        if (docker.networks.get(name)?.labels.project === project.name) {
            docker.networks.delete(name);
            output += ` ✔ Network ${name} Removed\n`;
        }
    if (has('-v'))
        for (const name of project.volumes) if (docker.volumes.delete(name)) output += ` ✔ Volume ${name} Removed\n`;
    return output;
}

const chosen = ({state}: Context, project: Project, {values}: Arguments): Container[] => {
    for (const name of values)
        if (!project.services.some(item => item.name === name)) dockerFail(`no such service: ${name}`);
    return containersOf(state, project).filter(({labels}) => !values.length || values.includes(labels.service));
};

function exec({state, runLine}: Context, project: Project, {values, get}: Arguments): string {
    const [name, ...words] = values;
    if (!words.length) dockerFail('requires at least 2 arg(s), only received 1');
    const container = containerOf(state, project, name);
    if (!container || container.status !== 'running') return dockerFail(`service "${name}" is not running`);
    if (!isShellCommand(words) && !hasProgram(container, viewFiles(state, container), words[0]))
        dockerFail(
            `OCI runtime exec failed: exec failed: unable to start container process: exec: "${words[0]}": executable file not found in $PATH`,
            127,
        );
    const {stdout, stderr, code} = runInside(state, container, toLine(words), runLine, {user: get('-u')});
    state.stderr += stderr;
    state.code = code;
    return stdout;
}

/** `docker compose run --rm web npm test`: a new container for one command. */
function runOnce(context: Context, project: Project, {values, has}: Arguments): string {
    const {state, runLine} = context;
    const [name, ...command] = values;
    const service = project.services.find(item => item.name === name) ?? dockerFail(`no such service: ${name}`);
    if (Object.keys(service.dependsOn).length)
        up(context, project, {
            values: Object.keys(service.dependsOn),
            has: flag => flag === '-d',
            get: () => undefined,
            all: () => [],
        });
    if (service.build && !findImage(state, imageNameOf(project, service))) buildService(context, project, service);
    const image = takeImage(state, imageNameOf(project, service), reason => dockerFail(reason));
    for (const network of service.options.networks)
        if (!state.docker.networks.has(network)) state.docker.networks.set(network, {labels: {project: project.name}});
    waitFor(context, project, service);
    const container = createContainer(state, {
        ...service.options,
        ports: [],
        command: command.length ? command : service.options.command,
        name: `${project.name}-${name}-run-${state.docker.counter}`,
        imageName: imageNameOf(project, service),
        image,
        labels: {project: project.name, service: `${name}-run`},
    });
    start(state, container, runLine);
    if (container.status === 'running') stop(container);
    const {log, code} = container;
    if (has('--rm')) removeContainer(state, container, true);
    state.code = code;
    return log;
}

const forAll = (
    usage: string,
    word: string,
    act: (context: Context, container: Container) => void,
): ComposeCommand => ({
    usage,
    run: (context, project, args) =>
        chosen(context, project, args)
            .map(container => {
                act(context, container);
                return ` ✔ Container ${container.name} ${word}\n`;
            })
            .join(''),
});

type ComposeCommand = Spec & {run: (context: Context, project: Project, args: Arguments) => string};

const commands: Record<string, ComposeCommand> = {
    up: {
        usage: 'compose up [-d] [--build]',
        flags: ['-d|--detach', '--build', '--wait', '--force-recreate', '--remove-orphans'],
        run: up,
    },
    down: {usage: 'compose down [-v]', flags: ['-v|--volumes', '--remove-orphans'], run: down},
    ps: {
        usage: 'compose ps [-a]',
        flags: ['-a|--all'],
        run: (context, project, args) =>
            showTable(
                ['NAME', 'IMAGE', 'SERVICE', 'STATUS', 'PORTS'],
                chosen(context, project, args)
                    .filter(({status}) => args.has('-a') || status === 'running' || status === 'restarting')
                    .map(item => [
                        item.name,
                        item.imageName,
                        item.labels.service,
                        showStatus(context.state, item, context.runLine),
                        showPorts(item),
                    ]),
            ),
    },
    logs: {
        usage: 'compose logs [service]',
        flags: ['-f|--follow', '-t|--timestamps'],
        options: ['-n|--tail'],
        run: (context, project, args) =>
            chosen(context, project, args)
                .flatMap(({log, labels}) =>
                    log
                        .split('\n')
                        .filter(Boolean)
                        .slice(-Number(args.get('-n') ?? 1000))
                        .map(line => `${labels.service}-1  | ${line}\n`),
                )
                .join(''),
    },
    build: {
        usage: 'compose build [service]',
        flags: ['--no-cache', '--pull'],
        run: (context, project, {values, has}) =>
            project.services
                .filter(item => item.build && (!values.length || values.includes(item.name)))
                .map(item => buildService(context, project, item, has('--no-cache')))
                .join(''),
    },
    pull: {
        usage: 'compose pull',
        run: ({state}, project) =>
            project.services
                .filter(item => item.image && !item.build)
                .map(item => {
                    takeImage(state, item.image!, reason => dockerFail(`Error response from daemon: ${reason}`));
                    return ` ✔ Image ${item.image} Pulled\n`;
                })
                .join(''),
    },
    exec: {
        usage: 'compose exec <service> <command>',
        flags: ['-T', '-i', '-t'],
        options: ['-u|--user', '-e|--env', '-w|--workdir'],
        stops: true,
        run: exec,
    },
    run: {
        usage: 'compose run --rm <service> [command]',
        flags: ['--rm', '-T', '-i', '-t', '-d'],
        options: ['-e|--env'],
        stops: true,
        run: runOnce,
    },
    stop: forAll('compose stop [service]', 'Stopped', (_, container) => stop(container)),
    start: forAll('compose start [service]', 'Started', ({state, runLine}, container) => {
        if (container.status !== 'running') start(state, container, runLine);
    }),
    restart: forAll('compose restart [service]', 'Started', ({state, runLine}, container) => {
        stop(container);
        start(state, container, runLine);
    }),
    config: {
        usage: 'compose config [--services]',
        flags: ['--services', '-q|--quiet'],
        run: (_, project, {has}) =>
            has('-q')
                ? ''
                : has('--services')
                  ? project.services.map(({name}) => `${name}\n`).join('')
                  : `name: ${project.name}\nservices:\n${project.services
                        .map(
                            item =>
                                `  ${item.name}:\n    image: ${imageNameOf(project, item)}\n${
                                    Object.entries(item.options.env).length
                                        ? `    environment:\n${Object.entries(item.options.env)
                                              .map(([name, value]) => `      ${name}: ${value}\n`)
                                              .join('')}`
                                        : ''
                                }${item.options.ports.map(({host, inside}, index) => `${index ? '' : '    ports:\n'}      - "${host}:${inside}"\n`).join('')}`,
                        )
                        .join('')}`,
    },
};

/** Options that stand before the command: `docker compose -f other.yaml up`. */
const common: Spec = {
    usage: 'compose [-f file] <command>',
    options: ['-f|--file', '-p|--project-name', '--profile', '--env-file'],
    stops: true,
};

export function composeCommand(context: Context, words: readonly string[]): string {
    const before = readArguments('compose', common, words);
    const [name, ...rest] = before.values;
    if (name === undefined || !Object.hasOwn(commands, name)) {
        const list = Object.values(commands)
            .map(({usage}) => `  ${usage}\n`)
            .join('');
        return name === undefined
            ? `Usage:  docker compose COMMAND\n\nCommands:\n${list}`
            : dockerFail(`unknown docker command: "compose ${name}"`);
    }
    const command = commands[name];
    if (rest[0] === '--help') return `Usage:  docker ${command.usage}\n`;
    const args = readArguments(`compose ${name}`, command, rest);
    return command.run(context, readProject(context, before), args);
}
