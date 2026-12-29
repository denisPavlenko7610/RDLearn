/** Makes and removes containers: `docker run` and Compose share it. */
import {resolvePath, type ShellState} from '../computer.ts';
import {hash} from '../git/repository.ts';
import {fullName} from './catalog.ts';
import {daemonFail, dockerFail, prepareVolume, shortId} from './container.ts';
import type {Container, ContainerOptions, Image, Mount} from './model.ts';

const moods = ['brave', 'calm', 'clever', 'eager', 'gentle', 'happy', 'jolly', 'quick', 'sharp', 'sunny'];
const people = ['babbage', 'curie', 'darwin', 'euler', 'goodall', 'hopper', 'lovelace', 'noether', 'tesla', 'turing'];

/** `8080:80`, `127.0.0.1:8080:80` or `80` with any free port of the computer. */
export function readPort(state: ShellState, text: string): {host: number; inside: number} {
    const parts = text.replace(/\/tcp$/, '').split(':');
    if (!parts.slice(-2).every(part => /^\d{1,5}$/.test(part) && Number(part) > 0 && Number(part) < 65536))
        dockerFail(`invalid containerPort: ${text}`, 125);
    const inside = Number(parts.at(-1));
    return {host: parts.length > 1 ? Number(parts.at(-2)) : 32768 + state.docker.counter, inside};
}

/** `data:/var/lib/data`, `./site:/usr/share/nginx/html:ro` or `/data` without a name. */
export function readMount(state: ShellState, text: string, folder = state.cwd): Mount {
    const parts = text.split(':');
    const readOnly = parts.length === 3 && parts[2].split(',').includes('ro');
    const [source, target] =
        parts.length === 1 ? [hash(`volume ${state.docker.counter} ${text}`) + hash(text).slice(0, 24), text] : parts;
    if (!target?.startsWith('/'))
        dockerFail(
            `invalid volume specification: '${text}': invalid mount path: '${target}' mount path must be absolute`,
            125,
        );
    const isBind = /^[./~]/.test(source);
    if (!isBind && parts.length > 1 && !/^[a-zA-Z0-9][\w.-]*$/.test(source))
        dockerFail(`create ${source}: "${source}" includes invalid characters for a local volume name`, 125);
    return {
        source: isBind ? resolvePath({...state, cwd: folder}, source) : source,
        target: target.replace(/(.)\/$/, '$1'),
        kind: isBind ? 'bind' : 'volume',
        readOnly,
    };
}

/** `--mount type=bind,source=./site,target=/app,readonly`. */
export function readLongMount(state: ShellState, text: string): Mount {
    const fields = Object.fromEntries(text.split(',').map(item => item.split('=', 2) as [string, string]));
    const target = fields.target ?? fields.dst ?? fields.destination;
    const source = fields.source ?? fields.src ?? '';
    if (!target) dockerFail(`invalid argument "${text}" for "--mount" flag: target is required`, 125);
    const isBind = fields.type === 'bind';
    if (isBind && !state.files.has(resolvePath(state, source)))
        dockerFail(`invalid mount config for type "bind": bind source path does not exist: ${source}`, 125);
    return {
        source: isBind ? resolvePath(state, source) : source,
        target,
        kind: isBind ? 'bind' : 'volume',
        readOnly: 'readonly' in fields || 'ro' in fields,
    };
}

export function readMemory(text: string | undefined): number | undefined {
    if (text === undefined) return undefined;
    const [, size, unit] = /^(\d+(?:\.\d+)?)([bkmg]?)b?$/i.exec(text) ?? [];
    if (!size) dockerFail(`invalid argument "${text}" for "-m, --memory" flag: invalid size`, 125);
    return Number(size) * {b: 1e-6, k: 1e-3, m: 1, g: 1024, '': 1e-6}[unit.toLowerCase() as 'm'];
}

/** Lines `NAME=value` of an env file. */
export function readEnvFile(state: ShellState, path: string, folder = state.cwd): Record<string, string> {
    const text = state.files.get(resolvePath({...state, cwd: folder}, path));
    if (typeof text !== 'string') dockerFail(`open ${path}: no such file or directory`, 125);
    return Object.fromEntries(
        (text as string)
            .split('\n')
            .map(line => line.trim())
            .filter(line => line && !line.startsWith('#') && line.includes('='))
            .map(line => [line.slice(0, line.indexOf('=')).trim(), line.slice(line.indexOf('=') + 1).trim()]),
    );
}

export function findContainer(state: ShellState, name: string): Container {
    const found = state.docker.containers.find(
        item => item.name === name || (name.length >= 2 && item.id.startsWith(name)),
    );
    return found ?? daemonFail(`No such container: ${name}`);
}

export function createContainer(
    state: ShellState,
    {
        name: given,
        imageName,
        image,
        terminal = false,
        ...options
    }: ContainerOptions & {name?: string; imageName: string; image: Image; terminal?: boolean},
): Container {
    const {docker} = state;
    const number = docker.counter++;
    const id = hash(`container ${number} ${image.id} ${given ?? ''}`) + hash(String(number)).slice(0, 24);
    const names = Array.from(
        {length: 100},
        (_, step) => `${moods[(number * 7 + 3 + step) % 10]}_${people[(number * 3 + 6 + Math.floor(step / 10)) % 10]}`,
    );
    const name = given ?? names.find(item => docker.containers.every(other => other.name !== item))!;
    if (!/^[a-zA-Z0-9][\w.-]+$/.test(name))
        daemonFail(`Invalid container name (${name}), only [a-zA-Z0-9][a-zA-Z0-9_.-] are allowed`, 125);
    const same = docker.containers.find(item => item.name === name);
    if (same) {
        daemonFail(
            `Conflict. The container name "/${name}" is already in use by container "${shortId(same.id)}". You have to remove (or rename) that container to be able to reuse that name.`,
            125,
        );
    }
    for (const network of options.networks)
        if (!docker.networks.has(network))
            daemonFail(`failed to set up container networking: network ${network} not found`, 125);
    const user = (options.user ?? image.user).split(':')[0];
    if (!image.users.includes(user) && !/^\d+$/.test(user))
        daemonFail(`unable to find user ${user}: no matching entries in passwd file`, 126);
    const own = image.volumes
        .filter(target => !options.mounts.some(mount => mount.target === target))
        .map(target => readMount(state, target));
    const mounts = [...options.mounts, ...own];
    const container: Container = {
        ...options,
        mounts,
        id,
        name,
        imageName: docker.images.get(fullName(imageName)) ? imageName : shortId(image.id),
        image,
        files: new Map(image.files),
        status: 'created',
        code: 0,
        log: '',
        terminal,
    };
    for (const mount of mounts) {
        if (mount.kind === 'volume') prepareVolume(state, container, mount);
        else if (!state.files.has(mount.source)) {
            // Docker makes the missing folder itself, and it belongs to root.
            state.files.set(mount.source, null);
            state.access.set(mount.source, {owner: 'root', mode: 0o755});
        }
    }
    docker.containers.push(container);
    return container;
}

export const isAnonymous = ({kind, source}: Mount) => kind === 'volume' && /^[0-9a-f]{64}$/.test(source);

export function removeContainer(state: ShellState, container: Container, withVolumes = false) {
    const {docker} = state;
    docker.containers = docker.containers.filter(item => item !== container);
    docker.removed.push(container.name);
    if (withVolumes) for (const mount of container.mounts.filter(isAnonymous)) docker.volumes.delete(mount.source);
}

export const usersOfVolume = (state: ShellState, name: string) =>
    state.docker.containers.filter(({mounts}) => mounts.some(({kind, source}) => kind === 'volume' && source === name));
