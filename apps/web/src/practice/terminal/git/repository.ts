import {
    ShellError,
    baseName,
    childrenOf,
    create,
    isFolder,
    isInside,
    parentOf,
    remove,
    type ShellState,
} from '../computer.ts';
import type {Commit, Repository, Tree} from './model.ts';
import {mergeTexts} from './text-lines.ts';

export function gitFail(message: string, code = 128): never {
    throw new ShellError('git', message, code);
}

/** The repository of a folder: its own or the nearest one above. */
export function findRepository(state: ShellState, from = state.cwd): Repository | undefined {
    for (let folder = from; ; folder = parentOf(folder)) {
        if (isFolder(state, folder === '/' ? '/.git' : `${folder}/.git`)) return state.git.repositories.get(folder);
        if (folder === '/') return undefined;
    }
}

export const shortId = (id: string) => id.slice(0, 7);
export const titleOf = (commit: Commit) => commit.message.split('\n')[0];

/** Forty hexadecimal digits that depend on everything a commit holds, as SHA-1 does. */
export function hash(text: string): string {
    let id = '';
    for (let part = 0; id.length < 40; part++) {
        let value = 0x811c9dc5 ^ (part * 0x9e3779b1);
        for (let index = 0; index < text.length; index++)
            value = Math.imul(value ^ text.charCodeAt(index), 0x01000193 + part * 2);
        value = Math.imul(value ^ (value >>> 15), 0x2c1b3c6d);
        id += ((value ^ (value >>> 13)) >>> 0).toString(16).padStart(8, '0');
    }
    return id;
}

export const readSetting = (state: ShellState, repository: Repository | undefined, name: string) =>
    repository?.settings.get(name) ?? state.git.settings.get(name);

export function addCommit(
    state: ShellState,
    repository: Repository,
    {parents, tree, message, author}: Pick<Commit, 'parents' | 'tree' | 'message'> & {author?: string},
): Commit {
    const name = author ?? readSetting(state, repository, 'user.name');
    const email = readSetting(state, repository, 'user.email');
    if (!name || (!author && !email)) {
        gitFail(
            'Author identity unknown\n\n*** Please tell me who you are.\n\nRun\n\n' +
                '  git config --global user.email "you@example.com"\n  git config --global user.name "Your Name"\n',
        );
    }
    const time = state.git.clock++;
    const files = [...tree].sort(([a], [b]) => (a < b ? -1 : 1));
    const id = hash(JSON.stringify([parents, files, message, name, time]));
    const commit = {id, parents, tree: new Map(files), message, author: author ?? `${name} <${email}>`, time};
    repository.commits.set(id, commit);
    return commit;
}

export function headId(repository: Repository): string | undefined {
    const {head} = repository;
    return 'branch' in head ? repository.branches.get(head.branch) : head.commit;
}

export function headTree(repository: Repository): Tree {
    const id = headId(repository);
    return id ? repository.commits.get(id)!.tree : new Map();
}

/** Moves the current branch, or HEAD itself when it is detached. */
export function moveHead(repository: Repository, id: string, note: string) {
    if ('branch' in repository.head) repository.branches.set(repository.head.branch, id);
    else repository.head = {commit: id};
    repository.log.unshift({commit: id, note});
}

/** The commit and everything it grew from, the newest first. */
export function historyOf(repository: Repository, ...starts: string[]): Commit[] {
    const found = new Map<string, Commit>();
    const queue = [...starts];
    for (let id = queue.pop(); id; id = queue.pop()) {
        if (found.has(id)) continue;
        const commit = repository.commits.get(id)!;
        found.set(id, commit);
        queue.push(...commit.parents);
    }
    return [...found.values()].sort((a, b) => b.time - a.time);
}

export const isAncestor = (repository: Repository, older: string, newer: string) =>
    historyOf(repository, newer).some(commit => commit.id === older);

/** The last commit that both histories share. */
export function findBase(repository: Repository, one: string, other: string): Commit | undefined {
    const mine = new Set(historyOf(repository, one).map(commit => commit.id));
    return historyOf(repository, other).find(commit => mine.has(commit.id));
}

/** `HEAD~2`, `main^`, `origin/main`, `v1.0`, `HEAD@{1}` or the start of an id. */
export function findCommit(repository: Repository, name: string): Commit | undefined {
    const [, start, steps] = /^(.+?)((?:[~^]\d*)*)$/.exec(name) ?? [];
    if (!start) return undefined;
    const past = /^HEAD@\{(\d+)\}$/.exec(start);
    const byId = /^[0-9a-f]{4,40}$/.test(start)
        ? [...repository.commits.keys()].filter(id => id.startsWith(start))
        : [];
    const id =
        start === 'HEAD' || start === '@'
            ? headId(repository)
            : past
              ? repository.log[Number(past[1])]?.commit
              : (repository.branches.get(start) ??
                repository.tags.get(start)?.commit ??
                repository.tracking.get(start) ??
                (byId.length === 1 ? byId[0] : undefined));
    let commit = id ? repository.commits.get(id) : undefined;
    for (const [, sign, digits] of steps.matchAll(/([~^])(\d*)/g)) {
        const count = digits === '' ? 1 : Number(digits);
        if (sign === '^') commit = count ? repository.commits.get(commit?.parents[count - 1] ?? '') : commit;
        else for (let step = 0; step < count; step++) commit = repository.commits.get(commit?.parents[0] ?? '');
    }
    return commit;
}

export function demandCommit(repository: Repository, name: string): Commit {
    return (
        findCommit(repository, name) ??
        gitFail(
            `fatal: ambiguous argument '${name}': unknown revision or path not in the working tree.\n` +
                `Use '--' to separate paths from revisions, like this:\n'git <command> [<revision>...] -- [<file>...]'`,
        )
    );
}

/** Rules of `.gitignore`: a name, `*.log`, `folder/` and `!exception`. */
function readIgnored(text: string): (path: string) => boolean {
    const rules = text
        .split('\n')
        .map(line => line.trim())
        .filter(line => line && !line.startsWith('#'))
        .map(line => {
            const kept = line.startsWith('!');
            const body = line.slice(kept ? 1 : 0);
            const pattern = body.replace(/^\/|\/$/g, '');
            const source = pattern
                .replace(/[.+^${}()|[\]\\]/g, '\\$&')
                .replace(/\*\*\/?|\*|\?/g, part => (part.startsWith('**') ? '.*' : part === '*' ? '[^/]*' : '[^/]'));
            const anywhere = !pattern.includes('/') && !body.startsWith('/');
            return {
                kept,
                test: new RegExp(`${anywhere ? '(^|/)' : '^'}${source}${body.endsWith('/') ? '/' : '(/|$)'}`),
            };
        });
    return path => rules.reduce((ignored, {kept, test}) => (test.test(path) ? !kept : ignored), false);
}

/** Texts of the files in the folder of the repository, `.git` and nested repositories excluded. */
export function readWorkTree(state: ShellState, repository: Repository): Map<string, string> {
    const {root} = repository;
    const nested = [...state.git.repositories.keys()].filter(other => isInside(other, root) && state.files.has(other));
    const files = [...state.files].filter(
        (entry): entry is [string, string] =>
            entry[1] !== null &&
            isInside(entry[0], root) &&
            !isInside(entry[0], `${root}/.git`) &&
            !nested.some(other => isInside(entry[0], other)),
    );
    return new Map(files.map(([path, text]): [string, string] => [path.slice(root.length + 1), text]).sort());
}

/** The files nobody has added and `.gitignore` does not hide. */
export function findUntracked(state: ShellState, repository: Repository): string[] {
    const files = readWorkTree(state, repository);
    const isIgnored = readIgnored(files.get('.gitignore') ?? '');
    return [...files.keys()].filter(
        path => !repository.index.has(path) && !repository.conflicts.has(path) && !isIgnored(path),
    );
}

export function writeWorkFile(state: ShellState, repository: Repository, path: string, text: string | undefined) {
    const full = `${repository.root}/${path}`;
    if (text === undefined) {
        remove(state, full);
        // Git keeps no empty folders.
        for (let folder = parentOf(full); folder !== repository.root; folder = parentOf(folder)) {
            if (childrenOf(state, folder).length || folder === state.cwd) break;
            remove(state, folder);
        }
        return;
    }
    const missing: string[] = [];
    for (let folder = parentOf(full); !state.files.has(folder); folder = parentOf(folder)) missing.unshift(folder);
    for (const folder of missing) create(state, 'git', baseName(folder), folder, null);
    if (state.files.has(full)) state.files.set(full, text);
    else create(state, 'git', path, full, text);
}

export const changedPaths = (before: Tree, after: Tree) =>
    [...new Set([...before.keys(), ...after.keys()])].filter(path => before.get(path) !== after.get(path)).sort();

/** Puts another commit into the folder. Changes that were never committed stay, or the command refuses. */
export function checkOutTree(state: ShellState, repository: Repository, target: Tree, action: string, advice = action) {
    const files = readWorkTree(state, repository);
    const current = headTree(repository);
    const paths = changedPaths(current, target);
    const edited = paths.filter(
        path =>
            files.get(path) !== target.get(path) &&
            (files.get(path) !== current.get(path) || repository.index.get(path) !== current.get(path)),
    );
    const untracked = edited.filter(path => !repository.index.has(path) && !current.has(path));
    if (edited.length) {
        const isUntracked = untracked.length === edited.length;
        gitFail(
            `error: ${isUntracked ? 'The following untracked working tree files' : 'Your local changes to the following files'} ` +
                `would be overwritten by ${action}:\n${edited.map(path => `\t${path}\n`).join('')}` +
                (isUntracked
                    ? `Please move or remove them before you ${advice}.`
                    : `Please commit your changes or stash them before you ${advice}.`) +
                '\nAborting',
            1,
        );
    }
    for (const path of paths) {
        writeWorkFile(state, repository, path, target.get(path));
        setIndex(repository, path, target.get(path));
    }
}

/** Makes the folder and the index equal to a commit and forgets the changes, as `reset --hard`. */
export function forceTree(state: ShellState, repository: Repository, target: Tree) {
    const files = readWorkTree(state, repository);
    for (const path of new Set([
        ...repository.index.keys(),
        ...repository.conflicts.keys(),
        ...headTree(repository).keys(),
        ...target.keys(),
    ]))
        if (files.get(path) !== target.get(path)) writeWorkFile(state, repository, path, target.get(path));
    repository.index = new Map(target);
    repository.conflicts.clear();
}

export function setIndex(repository: Repository, path: string, text: string | undefined) {
    if (text === undefined) repository.index.delete(path);
    else repository.index.set(path, text);
}

/** Three texts of every file become one: what one side left alone the other may change. */
export function mergeTrees(base: Tree, ours: Tree, theirs: Tree, names: {ours: string; theirs: string}) {
    const tree = new Map(ours);
    const conflicts: Repository['conflicts'] = new Map();
    let output = '';
    for (const path of changedPaths(ours, theirs)) {
        const [was, mine, other] = [base.get(path), ours.get(path), theirs.get(path)];
        if (other === was) continue;
        if (mine === was) {
            if (other === undefined) tree.delete(path);
            else tree.set(path, other);
            continue;
        }
        if (mine === undefined || other === undefined) {
            const [kept, gone] = mine === undefined ? [names.theirs, names.ours] : [names.ours, names.theirs];
            output += `CONFLICT (modify/delete): ${path} deleted in ${gone} and modified in ${kept}.  Version ${kept} of ${path} left in tree.\n`;
            tree.set(path, (mine ?? other)!);
            conflicts.set(path, {ours: mine, theirs: other});
            continue;
        }
        const merged = mergeTexts(was ?? '', mine, other, names);
        tree.set(path, merged.text);
        output += `Auto-merging ${path}\n`;
        if (!merged.conflicts) continue;
        output += `CONFLICT (${was === undefined ? 'add/add' : 'content'}): Merge conflict in ${path}\n`;
        conflicts.set(path, {ours: mine, theirs: other});
    }
    return {tree, conflicts, output};
}

/** Remembers where two changes met; until the answer is added, the index holds our version. */
export function holdConflicts(repository: Repository, conflicts: Repository['conflicts']) {
    repository.conflicts = conflicts;
    for (const [path, {ours}] of conflicts) setIndex(repository, path, ours);
}
