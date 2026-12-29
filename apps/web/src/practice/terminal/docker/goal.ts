import type {ShellState} from '../computer.ts';
import {fullName} from './catalog.ts';
import {fullEnv, healthOf, userOf, viewFiles, type RunLine} from './container.ts';
import {sizeOf, type FileTree} from './model.ts';

export interface ContainerGoal {
    image?: string;
    running?: boolean;
    health?: 'healthy' | 'unhealthy';
    /** `8080:80`. */
    ports?: string[];
    /** Nothing of it is open to the outside. */
    closed?: true;
    env?: Record<string, string>;
    networks?: string[];
    /** What is mounted, by the folder inside: `{"/data": "menu-data"}`. */
    mounts?: Record<string, string>;
    restart?: string;
    memoryMb?: number;
    user?: string;
    exitCode?: number;
    log?: string;
}

export interface ImageGoal {
    maxMb?: number;
    user?: string;
    has?: string[];
    lacks?: string[];
    /** No layer keeps this text, not even one that a later layer hides. */
    hides?: string;
    health?: true;
    base?: string;
}

/** What became of Docker; `null` instead of a description means that it must be gone. */
export interface DockerGoal {
    containers?: Record<string, ContainerGoal | null>;
    images?: Record<string, ImageGoal | null>;
    volumes?: Record<string, Record<string, string> | null>;
    networks?: Record<string, true | null>;
    published?: string[];
    /** Steps the last build took from the cache: the beginnings of their lines. */
    cached?: string[];
    /** Steps the last build had to do again. */
    fresh?: string[];
    /** Containers that were removed on the way, even if a new one took the name. */
    removed?: string[];
    /** At most this many images that lost their names to newer builds. */
    untagged?: number;
    /** At most this many containers, stopped ones included. */
    maxContainers?: number;
}

const everyEntry = <T>(
    items: Record<string, T | null> | undefined,
    isRight: (name: string, wanted: T | null) => boolean,
) => Object.entries(items ?? {}).every(([name, wanted]) => isRight(name, wanted));

const holds = (files: FileTree, wanted: Record<string, string>) =>
    Object.entries(wanted).every(([path, text]) => files.get(path)?.includes(text) ?? false);

export function isDockerRight(state: ShellState, goal: DockerGoal, runLine: RunLine): boolean {
    const {containers, images, volumes, networks, registry, lastBuild, removed} = state.docker;
    return (
        everyEntry(goal.containers, (name, wanted) => {
            const found = containers.find(item => item.name === name);
            if (!wanted || !found) return !wanted && !found;
            const env = fullEnv(found);
            return (
                (wanted.image === undefined || fullName(found.imageName) === fullName(wanted.image)) &&
                (wanted.running === undefined || (found.status === 'running') === wanted.running) &&
                (wanted.health === undefined || healthOf(state, found, runLine) === wanted.health) &&
                (wanted.ports ?? []).every(port =>
                    found.ports.some(({host, inside}) => `${host}:${inside}` === port),
                ) &&
                (!wanted.closed || !found.ports.length) &&
                Object.entries(wanted.env ?? {}).every(([key, value]) => env[key] === value) &&
                (wanted.networks ?? []).every(network => found.networks.includes(network)) &&
                Object.entries(wanted.mounts ?? {}).every(([target, source]) =>
                    found.mounts.some(mount => mount.target === target && mount.source === source),
                ) &&
                (wanted.restart === undefined || found.restart === wanted.restart) &&
                (wanted.memoryMb === undefined || found.memoryMb === wanted.memoryMb) &&
                (wanted.user === undefined || userOf(found) === wanted.user) &&
                (wanted.exitCode === undefined || (found.status === 'exited' && found.code === wanted.exitCode)) &&
                (wanted.log === undefined || found.log.includes(wanted.log)) &&
                viewFiles(state, found).size > 0
            );
        }) &&
        everyEntry(goal.images, (name, wanted) => {
            const found = images.get(fullName(name));
            if (!wanted || !found) return !wanted && !found;
            const kept =
                found.layers.map(({step}) => step).join('\n') +
                Object.values(found.env).join('\n') +
                [...found.files.values()].join('\n');
            return (
                (wanted.maxMb === undefined || sizeOf(found) <= wanted.maxMb) &&
                (wanted.user === undefined || found.user === wanted.user) &&
                (wanted.has ?? []).every(path => found.files.has(path)) &&
                !(wanted.lacks ?? []).some(path => found.files.has(path)) &&
                (wanted.hides === undefined || !kept.includes(wanted.hides)) &&
                (!wanted.health || found.health !== undefined) &&
                (wanted.base === undefined || found.layers[0].step === `FROM ${fullName(wanted.base)}`)
            );
        }) &&
        everyEntry(goal.volumes, (name, wanted) => {
            const found = volumes.get(name);
            return wanted && found ? holds(found.files, wanted) : !wanted && !found;
        }) &&
        everyEntry(goal.networks, (name, wanted) => networks.has(name) === (wanted !== null)) &&
        (goal.published ?? []).every(name => registry.has(name)) &&
        (goal.cached ?? []).every(step => lastBuild.cached.some(item => item.startsWith(step))) &&
        (goal.fresh ?? []).every(step => lastBuild.done.some(item => item.startsWith(step))) &&
        (goal.removed ?? []).every(name => removed.includes(name)) &&
        (goal.untagged === undefined ||
            [...images.keys()].filter(name => name.startsWith('<none>')).length <= goal.untagged) &&
        (goal.maxContainers === undefined || containers.length <= goal.maxContainers)
    );
}
