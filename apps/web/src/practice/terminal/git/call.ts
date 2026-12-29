import {isInside, resolvePath, type ShellState} from '../computer.ts';
import {wildcard} from '../file-commands.ts';
import type {Repository} from './model.ts';
import {gitFail} from './repository.ts';

export interface GitCall {
    state: ShellState;
    repository: Repository;
    /** The words that are neither options nor paths after `--`. */
    values: string[];
    paths: string[];
    flags: ReadonlySet<string>;
    options: ReadonlyMap<string, string>;
    runGit: (words: readonly string[]) => string;
    /** Starts a script of `.git/hooks` when there is one; false when it refused. */
    runHook: (name: string, args?: string[]) => {output: string; passed: boolean};
}

export interface GitCommand {
    usage: string;
    /** `--staged|--cached`: other spellings of one option follow the first. */
    flags?: string[];
    /** Options followed by a value. */
    options?: string[];
    /** Works outside a repository too. */
    anywhere?: true;
    run: (call: GitCall) => string;
}

export type GitCommands = Record<string, GitCommand>;

export function readArguments(command: GitCommand, words: readonly string[]) {
    const find = (list: string[] | undefined, word: string) =>
        list?.find(item => item.split('|').includes(word))?.split('|')[0];
    const values: string[] = [];
    const paths: string[] = [];
    const flags = new Set<string>();
    const options = new Map<string, string>();
    const queue = [...words];
    for (let word = queue.shift(); word !== undefined; word = queue.shift()) {
        const assigned = /^(--[\w-]+)=([\s\S]*)$/.exec(word);
        const flag = find(command.flags, word);
        const key = find(command.options, assigned?.[1] ?? word);
        if (word === '--') {
            paths.push(...queue);
            break;
        }
        if (!word.startsWith('-') || word === '-') values.push(word);
        else if (flag) flags.add(flag);
        else if (key) {
            const value = assigned ? assigned[2] : queue.shift();
            if (value === undefined) gitFail(`error: switch '${word}' requires a value`, 129);
            options.set(key, options.has(key) ? `${options.get(key)}\n\n${value}` : value);
        } else if (/^-\d+$/.test(word) && find(command.options, '-n')) options.set('-n', word.slice(1));
        else if (/^-[a-zA-Z]{2,}$/.test(word) && find([...(command.flags ?? [])], word.slice(0, 2)))
            // `-am` is `-a -m`.
            queue.unshift(word.slice(0, 2), `-${word.slice(2)}`);
        else if (/^-[a-zA-Z]./.test(word) && find(command.options, word.slice(0, 2)))
            queue.unshift(word.slice(0, 2), word.slice(2));
        else gitFail(`error: unknown option '${word}' in this terminal\nusage: ${command.usage}`, 129);
    }
    return {values, paths, flags, options};
}

/** The files a learner means by `.`, a folder, a name or a quoted pattern. */
export function matchPaths(
    call: Pick<GitCall, 'state' | 'repository'>,
    spec: string,
    paths: Iterable<string>,
): string[] {
    const {state, repository} = call;
    const full = resolvePath(state, spec);
    if (full !== repository.root && !isInside(full, repository.root)) {
        gitFail(`fatal: ${spec}: '${spec}' is outside repository at '${repository.root}'`);
    }
    const wanted = full.slice(repository.root.length + 1);
    const pattern = /[*?]/.test(wanted) && wildcard(wanted, index => '*?'.includes(wanted[index]));
    return [...paths].filter(
        path => !wanted || path === wanted || isInside(path, wanted) || (pattern && pattern.test(path)),
    );
}

/** A path as it looks from the current folder. */
export function showPath({state, repository}: Pick<GitCall, 'state' | 'repository'>, path: string): string {
    const full = `${repository.root}/${path}`.split('/');
    const here = state.cwd.split('/');
    let same = 0;
    while (same < here.length && same < full.length - 1 && here[same] === full[same]) same++;
    return '../'.repeat(here.length - same) + full.slice(same).join('/');
}
