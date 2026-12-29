import type {ShellState} from '../computer.ts';
import {commandOf, daemonFail, dockerFail, fullEnv, healthOf, userOf, workdirOf, type RunLine} from './container.ts';
import {findImage} from './images.ts';
import {sizeOf, type Container, type Image} from './model.ts';

const listEnv = (env: Record<string, string>) => Object.entries(env).map(([name, value]) => `${name}=${value}`);

function describeContainer(state: ShellState, container: Container, runLine: RunLine) {
    const {id, name, status, code, imageName, ports, mounts, networks, restart, memoryMb, outOfMemory} = container;
    const health = healthOf(state, container, runLine);
    return {
        Id: id,
        Name: `/${name}`,
        State: {
            Status: status,
            Running: status === 'running',
            ExitCode: code,
            OOMKilled: outOfMemory ?? false,
            ...(health ? {Health: {Status: health}} : {}),
        },
        Config: {
            Image: imageName,
            User: userOf(container) === 'root' ? '' : userOf(container),
            Env: listEnv(fullEnv(container)),
            Cmd: commandOf(container),
            WorkingDir: workdirOf(container),
        },
        HostConfig: {RestartPolicy: {Name: restart}, Memory: (memoryMb ?? 0) * 1024 * 1024},
        Mounts: mounts.map(({kind, source, target, readOnly}) => ({
            Type: kind,
            ...(kind === 'volume' ? {Name: source} : {Source: source}),
            Destination: target,
            RW: !readOnly,
        })),
        NetworkSettings: {
            Ports: Object.fromEntries(ports.map(({host, inside}) => [`${inside}/tcp`, [{HostPort: String(host)}]])),
            Networks: Object.fromEntries(networks.map(network => [network, {}])),
        },
    };
}

const describeImage = (names: string[], image: Image) => ({
    Id: `sha256:${image.id}`,
    RepoTags: names,
    Size: Math.round(sizeOf(image) * 1e6),
    Config: {
        User: image.user === 'root' ? '' : image.user,
        Env: listEnv(image.env),
        Cmd: image.command,
        Entrypoint: image.entrypoint,
        WorkingDir: image.workdir,
        ExposedPorts: image.ports.map(port => `${port}/tcp`),
    },
});

function describe(state: ShellState, name: string, runLine: RunLine): object {
    const {containers, images, volumes, networks} = state.docker;
    const container = containers.find(item => item.name === name || (name.length > 3 && item.id.startsWith(name)));
    if (container) return describeContainer(state, container, runLine);
    const image = findImage(state, name);
    if (image)
        return describeImage(
            [...images].filter(([, item]) => item === image).map(([item]) => item),
            image,
        );
    const volume = volumes.get(name);
    if (volume)
        return {
            Name: name,
            Driver: 'local',
            Mountpoint: `/var/lib/docker/volumes/${name}/_data`,
            Labels: volume.labels,
        };
    if (networks.has(name))
        return {
            Name: name,
            Driver: 'bridge',
            Containers: containers
                .filter(item => item.networks.includes(name) && item.status === 'running')
                .map(item => item.name),
        };
    return daemonFail(`No such object: ${name}`);
}

/** `{{.State.Status}}` and `{{json .Config.Env}}`; the rest of the template language is not here. */
function fillTemplate(template: string, value: object): string {
    return template.replace(/\{\{\s*(json\s+)?\.([\w.]*)\s*\}\}/g, (_, json: string | undefined, path: string) => {
        const found = path
            .split('.')
            .filter(Boolean)
            .reduce<unknown>(
                (item, key) => (item && typeof item === 'object' ? (item as Record<string, unknown>)[key] : undefined),
                value,
            );
        if (found === undefined) dockerFail(`template parsing error: can't evaluate field ${path}`);
        return json || typeof found === 'object' ? JSON.stringify(found) : String(found);
    });
}

export function inspect(
    state: ShellState,
    names: readonly string[],
    template: string | undefined,
    runLine: RunLine,
): string {
    const found = names.map(name => describe(state, name, runLine));
    return template === undefined
        ? `${JSON.stringify(found, null, 4)}\n`
        : found.map(item => `${fillTemplate(template, item)}\n`).join('');
}
