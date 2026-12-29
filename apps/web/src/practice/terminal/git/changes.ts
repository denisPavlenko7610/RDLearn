/** Commands that move work between the folder, the index and the history. */
import {baseName, create, isFolder, parentOf, resolvePath, type ShellState} from '../computer.ts';
import {matchPaths, showPath, type GitCall, type GitCommands} from './call.ts';
import {finishPicking} from './history.ts';
import {createRepository, type Tree} from './model.ts';
import {restoreFiles} from './restore.ts';
import {
    addCommit,
    changedPaths,
    checkOutTree,
    demandCommit,
    findCommit,
    findUntracked,
    forceTree,
    gitFail,
    headId,
    headTree,
    holdConflicts,
    mergeTrees,
    moveHead,
    readSetting,
    readWorkTree,
    setIndex,
    shortId,
    titleOf,
    writeWorkFile,
} from './repository.ts';
import {readChanges, showStatus, showTotals} from './show.ts';

/** Starts `.git` in a folder. */
export function initRepository(state: ShellState, root: string, branch: string) {
    if (!state.files.has(root)) create(state, 'git', baseName(root), root, null);
    if (!isFolder(state, `${root}/.git`)) create(state, 'git', '.git', `${root}/.git`, null);
    if (!state.files.has(`${root}/.git/hooks`)) create(state, 'git', 'hooks', `${root}/.git/hooks`, null);
    const repository = createRepository(root, branch);
    state.git.repositories.set(root, repository);
    return repository;
}

function add(call: GitCall): string {
    const {state, repository, flags} = call;
    const everything = flags.has('-A');
    const specs = [...call.values, ...call.paths];
    if (!specs.length && !everything) {
        return `Nothing specified, nothing added.\nhint: Maybe you wanted to say 'git add .'?\n`;
    }
    const files = readWorkTree(state, repository);
    const untracked = findUntracked(state, repository);
    const visible = new Set([...repository.index.keys(), ...repository.conflicts.keys(), ...untracked]);
    const chosen = new Set(everything && !specs.length ? visible : []);
    for (const spec of specs) {
        const found = matchPaths(call, spec, visible);
        const hidden = found.length ? [] : matchPaths(call, spec, files.keys());
        if (hidden.length && !flags.has('-f')) {
            gitFail(
                `The following paths are ignored by one of your .gitignore files:\n${spec}\n` +
                    `hint: Use -f if you really want to add them.`,
                1,
            );
        }
        const isRoot = resolvePath(state, spec) === repository.root || isFolder(state, resolvePath(state, spec));
        if (!found.length && !hidden.length && !isRoot) gitFail(`fatal: pathspec '${spec}' did not match any files`);
        for (const path of [...found, ...hidden]) chosen.add(path);
    }
    for (const path of chosen) {
        setIndex(repository, path, files.get(path));
        repository.conflicts.delete(path);
    }
    return '';
}

function commit(call: GitCall): string {
    const {state, repository, flags, options} = call;
    const {unfinished} = repository;
    if (flags.has('-a')) {
        const files = readWorkTree(state, repository);
        for (const path of [...repository.index.keys(), ...repository.conflicts.keys()])
            setIndex(repository, path, files.get(path));
        repository.conflicts.clear();
    }
    if (repository.conflicts.size) {
        gitFail(
            'error: Committing is not possible because you have unmerged files.\n' +
                "hint: Fix them up in the work tree, and then use 'git add/rm <file>'\n" +
                `hint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.\n` +
                [...repository.conflicts.keys()].map(path => `U\t${path}\n`).join(''),
        );
    }
    const headCommit = headId(repository) ? repository.commits.get(headId(repository)!) : undefined;
    const amended = flags.has('--amend') ? (headCommit ?? gitFail('fatal: You have nothing to amend.')) : undefined;
    if (amended && unfinished) gitFail(`fatal: You are in the middle of a ${unfinished.kind} -- cannot amend.`);
    const parents = amended ? amended.parents : headCommit ? [headCommit.id] : [];
    const before: Tree = parents.length ? repository.commits.get(parents[0])!.tree : new Map();
    const isEmpty = changedPaths(before, repository.index).length === 0;
    if (amended && isEmpty && !flags.has('--allow-empty')) {
        state.code = 1;
        return `You asked to amend the most recent commit, but doing so would make\nit empty. You can repeat your command with --allow-empty, or you can\nremove the commit entirely with "git reset HEAD^".\n`;
    }
    if (isEmpty && !flags.has('--allow-empty') && unfinished?.kind !== 'merge') {
        state.code = 1;
        return showStatus(call);
    }
    const hooks = !flags.has('--no-verify');
    const checked = hooks ? call.runHook('pre-commit') : {output: '', passed: true};
    if (!checked.passed) {
        state.code = 1;
        return checked.output;
    }
    const message = options.get('-m') ?? amended?.message ?? unfinished?.message;
    if (message === undefined) {
        gitFail(
            `hint: this terminal has no editor for messages: write git commit -m "text"\nAborting commit due to empty commit message.`,
            1,
        );
    }
    if (!message.trim()) gitFail('Aborting commit due to empty commit message.', 1);
    if (hooks) {
        const note = `${repository.root}/.git/COMMIT_EDITMSG`;
        if (state.files.has(note)) state.files.set(note, `${message}\n`);
        else create(state, 'git', note, note, `${message}\n`);
        const {output, passed} = call.runHook('commit-msg', ['.git/COMMIT_EDITMSG']);
        checked.output += output;
        if (!passed) {
            state.code = 1;
            return checked.output;
        }
    }
    if (unfinished && unfinished.kind !== 'merge') return checked.output + finishPicking(call, message);
    const made = addCommit(state, repository, {
        parents: unfinished ? [...parents, unfinished.commit] : parents,
        tree: repository.index,
        message,
    });
    const kind = amended ? ' (amend)' : unfinished ? ' (merge)' : parents.length ? '' : ' (initial)';
    moveHead(repository, made.id, `commit${kind}: ${titleOf(made)}`);
    repository.unfinished = undefined;
    const place = 'branch' in repository.head ? repository.head.branch : 'detached HEAD';
    const root = parents.length ? '' : ' (root-commit)';
    return (
        checked.output +
        `[${place}${root} ${shortId(made.id)}] ${titleOf(made)}\n` +
        (isEmpty || unfinished ? '' : showTotals(before, made.tree))
    );
}

function reset(call: GitCall): string {
    const {state, repository, flags, values} = call;
    const target = values[0] && findCommit(repository, values[0]);
    const specs = [...call.paths, ...values.slice(target ? 1 : 0)];
    const showEdited = () => {
        const {edited, files} = readChanges(call);
        return edited.length
            ? `Unstaged changes after reset:\n${edited.map(path => `${files.has(path) ? 'M' : 'D'}\t${path}\n`).join('')}`
            : '';
    };
    if (specs.length) {
        if (
            !specs.some(
                spec =>
                    matchPaths(call, spec, new Set([...repository.index.keys(), ...headTree(repository).keys()]))
                        .length,
            )
        )
            demandCommit(repository, specs[0]);
        restoreFiles(call, specs, target || undefined, 'index');
        return showEdited();
    }
    const commit = target || (headId(repository) ? demandCommit(repository, 'HEAD') : undefined);
    if (!commit) {
        repository.index.clear();
        return '';
    }
    if (flags.has('--soft') && repository.unfinished)
        gitFail('fatal: Cannot do a soft reset in the middle of a merge.');
    if (flags.has('--hard')) forceTree(state, repository, commit.tree);
    else if (!flags.has('--soft')) {
        repository.index = new Map(commit.tree);
        repository.conflicts.clear();
    }
    if (repository.unfinished?.kind !== 'rebase') repository.unfinished = undefined;
    if (commit.id !== headId(repository)) moveHead(repository, commit.id, `reset: moving to ${values[0]}`);
    if (flags.has('--hard')) return `HEAD is now at ${shortId(commit.id)} ${titleOf(commit)}\n`;
    return flags.has('--soft') ? '' : showEdited();
}

function stash(call: GitCall): string {
    const {state, repository, options, flags} = call;
    const [action = 'push', name] = call.values;
    const place = /(\d+)\}?$/.exec(name ?? '0');
    const index = Number(place?.[1] ?? 0);
    const find = () =>
        repository.stash[index] ??
        gitFail(name ? `error: ${name} is not a valid reference` : 'No stash entries found.', 1);
    if (action === 'list')
        return repository.stash.map(({message}, number) => `stash@{${number}}: ${message}\n`).join('');
    if (action === 'clear') {
        repository.stash = [];
        return '';
    }
    if (action === 'drop') {
        const {commit} = find();
        repository.stash.splice(index, 1);
        return `Dropped ${name ?? `refs/stash@{${index}}`} (${commit})\n`;
    }
    if (action === 'show') {
        const saved = repository.commits.get(find().commit)!;
        return showTotals(repository.commits.get(saved.parents[0])!.tree, saved.tree);
    }
    const head = headId(repository) ?? gitFail('You do not have the initial commit yet', 1);
    if (action === 'push' || action === 'save') {
        const {files, staged, edited, untracked} = readChanges(call);
        if (repository.conflicts.size) gitFail('error: could not write index: you have unmerged files', 1);
        const extra = flags.has('-u') ? untracked : [];
        if (!staged.length && !edited.length && !extra.length) return 'No local changes to save\n';
        const tree = new Map(
            [...repository.index.keys(), ...extra]
                .filter(path => files.has(path))
                .map(path => [path, files.get(path)!]),
        );
        const branch = 'branch' in repository.head ? repository.head.branch : '(no branch)';
        const top = repository.commits.get(head)!;
        const text = options.get('-m') ?? (action === 'save' ? name : undefined);
        const message = text ? `On ${branch}: ${text}` : `WIP on ${branch}: ${shortId(head)} ${titleOf(top)}`;
        const {id} = addCommit(state, repository, {parents: [head], tree, message});
        repository.stash.unshift({commit: id, message, extra});
        for (const path of extra) writeWorkFile(state, repository, path, undefined);
        forceTree(state, repository, top.tree);
        return `Saved working directory and index state ${message}\n`;
    }
    if (action !== 'pop' && action !== 'apply') gitFail(`fatal: unknown subcommand: ${action} in this terminal`, 129);
    const entry = find();
    const saved = repository.commits.get(entry.commit)!;
    const base = repository.commits.get(saved.parents[0])!.tree;
    const before = new Map(repository.index);
    const {tree, conflicts, output} = mergeTrees(base, headTree(repository), saved.tree, {
        ours: 'Updated upstream',
        theirs: 'Stashed changes',
    });
    checkOutTree(state, repository, tree, 'merge');
    // The changes come back as they were: in the folder, not yet chosen for a commit.
    repository.index = new Map(
        [...tree]
            .filter(([path]) => !before.has(path) && !conflicts.has(path) && !entry.extra.includes(path))
            .concat([...before]),
    );
    holdConflicts(repository, conflicts);
    if (conflicts.size) {
        state.code = 1;
        return `${output}The stash entry is kept in case you need it again.\n`;
    }
    if (action === 'pop') repository.stash.splice(index, 1);
    return showStatus(call) + (action === 'pop' ? `Dropped ${name ?? `refs/stash@{${index}}`} (${saved.id})\n` : '');
}

function remove(call: GitCall): string {
    const {state, repository, flags} = call;
    const {files, head} = readChanges(call);
    const found = [...call.values, ...call.paths].flatMap(spec => {
        const paths = matchPaths(call, spec, repository.index.keys());
        if (!paths.length) gitFail(`fatal: pathspec '${spec}' did not match any files`);
        if (isFolder(state, resolvePath(state, spec)) && !flags.has('-r'))
            gitFail(`fatal: not removing '${spec}' recursively without -r`);
        return paths;
    });
    const edited = found.filter(path => files.has(path) && files.get(path) !== head.get(path));
    if (edited.length && !flags.has('-f') && !flags.has('--cached')) {
        gitFail(
            `error: the following file has local modifications:\n    ${edited[0]}\n(use --cached to keep the file, or -f to force removal)`,
            1,
        );
    }
    for (const path of found) {
        repository.index.delete(path);
        repository.conflicts.delete(path);
        if (!flags.has('--cached') && files.has(path)) writeWorkFile(state, repository, path, undefined);
    }
    return found.map(path => `rm '${path}'\n`).join('');
}

function move(call: GitCall): string {
    const {state, repository, values} = call;
    if (values.length !== 2) gitFail('usage: git mv <from> <to>', 129);
    const [from, to] = values;
    const found = matchPaths(call, from, repository.index.keys());
    if (!found.length) gitFail(`fatal: not under version control, source=${from}, destination=${to}`);
    const source = resolvePath(state, from);
    const target = isFolder(state, resolvePath(state, to))
        ? `${resolvePath(state, to)}/${baseName(source)}`
        : resolvePath(state, to);
    if (state.files.has(target)) gitFail(`fatal: destination exists, source=${from}, destination=${to}`);
    if (!isFolder(state, parentOf(target))) gitFail(`fatal: renaming '${from}' failed: No such file or directory`);
    for (const path of found) {
        const next = target.slice(repository.root.length + 1) + `${repository.root}/${path}`.slice(source.length);
        const text = state.files.get(`${repository.root}/${path}`) ?? undefined;
        writeWorkFile(state, repository, next, text);
        writeWorkFile(state, repository, path, undefined);
        setIndex(repository, next, repository.index.get(path));
        repository.index.delete(path);
    }
    return '';
}

export const changeCommands: GitCommands = {
    init: {
        usage: 'git init [-b main] [folder]',
        options: ['-b|--initial-branch'],
        anywhere: true,
        run: ({state, values, options}) => {
            const root = resolvePath(state, values[0] ?? '.');
            const known = isFolder(state, `${root}/.git`) && state.git.repositories.has(root);
            if (!known)
                initRepository(
                    state,
                    root,
                    options.get('-b') ?? state.git.settings.get('init.defaultBranch') ?? 'main',
                );
            return `${known ? 'Reinitialized existing' : 'Initialized empty'} Git repository in ${root}/.git/\n`;
        },
    },
    config: {
        usage: 'git config [--global] <name> [value]',
        flags: ['--global', '--local', '--list|-l', '--unset', '--get'],
        anywhere: true,
        run: ({state, repository, flags, values}) => {
            const own = flags.has('--global') ? undefined : repository;
            const all = [...state.git.settings, ...(own?.settings ?? [])];
            // `git config list|get|set` is the newer spelling of the same.
            const [name, value] =
                ['list', 'get', 'set'].includes(values[0]) && !values[0].includes('.') ? values.slice(1) : values;
            if (flags.has('--list') || values[0] === 'list')
                return all.map(([key, text]) => `${key}=${text}\n`).join('');
            if (!name) gitFail('error: no action specified', 129);
            if (!name.includes('.')) gitFail(`error: key does not contain a section: ${name}`, 1);
            const target = own?.settings ?? state.git.settings;
            if (flags.has('--unset')) target.delete(name);
            else if (value === undefined) {
                const found = readSetting(state, own, name);
                if (found === undefined) state.code = 1;
                return found === undefined ? '' : `${found}\n`;
            } else if (!repository && !flags.has('--global')) gitFail('fatal: not in a git directory');
            else target.set(name, value);
            return '';
        },
    },
    add: {
        usage: 'git add <path>',
        flags: ['-A|--all', '-f|--force', '-u|--update'],
        run: add,
    },
    commit: {
        usage: 'git commit -m "message" [-a] [--amend] [--no-verify]',
        flags: ['-a|--all', '--amend', '--no-edit', '--allow-empty', '--no-verify|-n'],
        options: ['-m|--message'],
        run: commit,
    },
    restore: {
        usage: 'git restore [--staged] [--source=<name>] <path>',
        flags: ['--staged|-S', '--worktree|-W'],
        options: ['--source|-s'],
        run: call => {
            const {repository, flags, options} = call;
            const source = options.get('--source');
            const into = !flags.has('--staged') ? 'folder' : flags.has('--worktree') ? 'both' : 'index';
            restoreFiles(
                call,
                [...call.values, ...call.paths],
                source ? demandCommit(repository, source) : undefined,
                into,
            );
            return '';
        },
    },
    reset: {usage: 'git reset [--soft|--mixed|--hard] [name]', flags: ['--soft', '--mixed', '--hard'], run: reset},
    stash: {
        usage: 'git stash [push -m "text"|list|pop|apply|show|drop]',
        flags: ['-u|--include-untracked'],
        options: ['-m|--message'],
        run: stash,
    },
    rm: {usage: 'git rm [--cached] [-r] <path>', flags: ['--cached', '-r', '-f|--force'], run: remove},
    mv: {usage: 'git mv <from> <to>', run: move},
    clean: {
        usage: 'git clean -n|-f [-d]',
        flags: ['-n|--dry-run', '-f|--force', '-d'],
        run: call => {
            const {state, repository, flags} = call;
            if (!flags.has('-n') && !flags.has('-f')) {
                gitFail('fatal: clean.requireForce is true and -f not given: refusing to clean');
            }
            const known = [...repository.index.keys()].map(parentOfPath);
            const doomed = findUntracked(state, repository).filter(
                path => flags.has('-d') || !path.includes('/') || known.includes(parentOfPath(path)),
            );
            if (!flags.has('-n')) for (const path of doomed) writeWorkFile(state, repository, path, undefined);
            return doomed
                .map(path => `${flags.has('-n') ? 'Would remove' : 'Removing'} ${showPath(call, path)}\n`)
                .join('');
        },
    },
    tag: {
        usage: 'git tag [-a -m "text"] [name] [commit]',
        flags: ['-a|--annotate', '-d|--delete', '-l|--list'],
        options: ['-m|--message'],
        run: ({repository, flags, options, values}) => {
            const [name, target = 'HEAD'] = values;
            if (!name || flags.has('-l'))
                return [...repository.tags.keys()]
                    .sort()
                    .map(tag => `${tag}\n`)
                    .join('');
            if (flags.has('-d')) {
                const found = repository.tags.get(name) ?? gitFail(`error: tag '${name}' not found.`, 1);
                repository.tags.delete(name);
                return `Deleted tag '${name}' (was ${shortId(found.commit)})\n`;
            }
            if (repository.tags.has(name)) gitFail(`fatal: tag '${name}' already exists`);
            const message = options.get('-m');
            if (flags.has('-a') && message === undefined) {
                gitFail(
                    `hint: this terminal has no editor for messages: write git tag -a ${name} -m "text"\nfatal: no tag message?`,
                );
            }
            repository.tags.set(name, {commit: demandCommit(repository, target).id, message});
            return '';
        },
    },
};

const parentOfPath = (path: string) => parentOf(`/${path}`);
