/** Branches: where the learner is and how they get to another place. */
import type {ShellState} from '../computer.ts';
import {matchPaths, type GitCall, type GitCommands} from './call.ts';
import type {Commit, Repository} from './model.ts';
import {restoreFiles} from './restore.ts';
import {
    checkOutTree,
    demandCommit,
    findCommit,
    gitFail,
    headId,
    historyOf,
    isAncestor,
    shortId,
    titleOf,
    writeWorkFile,
} from './repository.ts';
import {countAhead, readChanges} from './show.ts';

export const placeName = ({head}: Repository) => ('branch' in head ? head.branch : head.commit);
export const demandHead = (repository: Repository) =>
    demandCommit(repository, headId(repository) ? 'HEAD' : gitFail('fatal: there are no commits yet'));

export function demandFinished({unfinished}: Repository, action: string) {
    if (unfinished) {
        gitFail(
            `fatal: cannot ${action} while ${{merge: 'merging', rebase: 'rebasing', 'cherry-pick': 'cherry-picking', revert: 'reverting'}[unfinished.kind]}\n` +
                `hint: finish it with "git ${unfinished.kind} --continue" or cancel it with "git ${unfinished.kind} --abort"`,
        );
    }
}

export function demandClean(call: GitCall, action: string) {
    const {staged, edited} = readChanges(call);
    if (staged.length || edited.length || call.repository.conflicts.size) {
        gitFail(
            `error: cannot ${action}: You have ${edited.length ? 'unstaged' : 'uncommitted'} changes.\nerror: Please commit or stash them.`,
            1,
        );
    }
}

/** Commits that no branch leads to are easy to lose, so Git names them. */
function describeLeft(repository: Repository, left: Commit): string {
    const kept = new Set(
        historyOf(
            repository,
            ...repository.branches.values(),
            ...repository.tracking.values(),
            ...[...repository.tags.values()].map(({commit}) => commit),
            headId(repository)!,
        ).map(({id}) => id),
    );
    const lost = historyOf(repository, left.id).filter(({id}) => !kept.has(id));
    if (!lost.length) return `Previous HEAD position was ${shortId(left.id)} ${titleOf(left)}\n`;
    return (
        `Warning: you are leaving ${lost.length} commit${lost.length === 1 ? '' : 's'} behind, not connected to\nany of your branches:\n\n` +
        lost.map(commit => `  ${shortId(commit.id)} ${titleOf(commit)}\n`).join('') +
        `\nIf you want to keep ${lost.length === 1 ? 'it' : 'them'} by creating a new branch, this may be a good time\nto do so with:\n\n` +
        ` git branch <new-branch-name> ${shortId(left.id)}\n\n`
    );
}

/** Makes another branch or commit current and puts its files into the folder. */
export function moveTo(
    state: ShellState,
    repository: Repository,
    head: Repository['head'],
    target: Commit | undefined,
) {
    demandFinished(repository, 'switch branch');
    const from = placeName(repository);
    const left = 'commit' in repository.head && repository.commits.get(repository.head.commit);
    if (target) checkOutTree(state, repository, target.tree, 'checkout', 'switch branches');
    repository.head = head;
    if (target) {
        const note = `checkout: moving from ${from} to ${placeName(repository)}`;
        repository.log.unshift({commit: target.id, note});
    }
    return left && left !== target ? describeLeft(repository, left) : '';
}

export function checkBranchName(name: string) {
    if (!/^[^\s~^:?*[\\]+$/.test(name) || /^[-/.]|\.\.|\/$|\.lock$|^HEAD$/.test(name)) {
        gitFail(`fatal: '${name}' is not a valid branch name`);
    }
}

function createBranch(repository: Repository, name: string, start?: string) {
    checkBranchName(name);
    if (repository.branches.has(name)) gitFail(`fatal: a branch named '${name}' already exists`);
    if (start === undefined && !headId(repository)) return undefined;
    const commit = findCommit(repository, start ?? 'HEAD') ?? gitFail(`fatal: not a valid object name: '${start}'`);
    repository.branches.set(name, commit.id);
    if (start && repository.tracking.has(start)) repository.upstreams.set(name, start);
    return commit;
}

export function switchTo(call: GitCall, name: string): string {
    const {state, repository} = call;
    const past = repository.log.map(({note}) => /^checkout: moving from (.+) to /.exec(note)?.[1]).find(Boolean);
    const target = name === '-' ? (past ?? gitFail('fatal: invalid reference: @{-1}')) : name;
    if ('branch' in repository.head && repository.head.branch === target) return `Already on '${target}'\n`;
    const remote = `origin/${target}`;
    if (!repository.branches.has(target) && repository.tracking.has(remote)) {
        createBranch(repository, target, remote);
        const output = moveTo(state, repository, {branch: target}, demandCommit(repository, target));
        return `${output}branch '${target}' set up to track '${remote}'.\nSwitched to a new branch '${target}'\n`;
    }
    if (repository.branches.has(target)) {
        const {edited, staged, files} = readChanges(call);
        const output = moveTo(state, repository, {branch: target}, demandCommit(repository, target));
        const kept = [...new Set([...edited, ...staged])]
            .map(path => `${files.has(path) ? 'M' : 'D'}\t${path}\n`)
            .join('');
        const found = countAhead(repository, target);
        return `${kept}${output}Switched to branch '${target}'\n${
            found && !found.ahead && !found.behind ? `Your branch is up to date with '${found.upstream}'.\n` : ''
        }`;
    }
    const commit = findCommit(repository, target);
    if (commit && call.flags.has('--detach')) return detach(call, target, commit);
    if (commit) {
        gitFail(
            `fatal: a branch is expected, got commit '${target}'\nhint: If you want to detach HEAD at the commit, try again with the --detach option.`,
        );
    }
    gitFail(`fatal: invalid reference: ${target}`);
}

function detach({state, repository, flags}: GitCall, name: string, commit: Commit): string {
    const output = moveTo(state, repository, {commit: commit.id}, commit);
    const place = `HEAD is now at ${shortId(commit.id)} ${titleOf(commit)}\n`;
    if (flags.has('--detach')) return output + place;
    return (
        `${output}Note: switching to '${name}'.\n\nYou are in 'detached HEAD' state. You can look around, make experimental\n` +
        `changes and commit them, and you can discard any commits you make in this\n` +
        `state without impacting any branches by switching back to a branch.\n\n` +
        `If you want to create a new branch to retain commits you create, you may\n` +
        `do so (now or later) by using -c with the switch command. Example:\n\n  git switch -c <new-branch-name>\n\nOr undo this operation with:\n\n  git switch -\n\n` +
        place
    );
}

function startBranch(call: GitCall, name: string): string {
    const {state, repository, values} = call;
    demandFinished(repository, 'switch branch');
    const commit = createBranch(repository, name, values[0]);
    moveTo(state, repository, {branch: name}, commit);
    return `Switched to a new branch '${name}'\n`;
}

function checkout(call: GitCall): string {
    const {state, repository, flags, options, values, paths} = call;
    const name = options.get('-b');
    if (name !== undefined) return startBranch(call, name);
    const side = flags.has('--ours') ? 'ours' : flags.has('--theirs') ? 'theirs' : undefined;
    if (side) {
        for (const spec of [...values, ...paths]) {
            const found = matchPaths(call, spec, repository.conflicts.keys());
            if (!found.length)
                gitFail(`error: path '${spec}' does not have ${side === 'ours' ? 'our' : 'their'} version`, 1);
            for (const path of found) writeWorkFile(state, repository, path, repository.conflicts.get(path)![side]);
        }
        return '';
    }
    const [target, ...rest] = values;
    const specs = [...rest, ...paths];
    if (specs.length) {
        restoreFiles(call, specs, target ? demandCommit(repository, target) : undefined, target ? 'both' : 'folder');
        return '';
    }
    if (target === undefined) gitFail('usage: git checkout <branch>', 129);
    const commit = findCommit(repository, target);
    if (target === '-' || repository.branches.has(target) || (!commit && repository.tracking.has(`origin/${target}`)))
        return switchTo(call, target);
    if (commit) return detach(call, target, commit);
    if (matchPaths(call, target, repository.index.keys()).length) {
        const count = restoreFiles(call, [target], undefined, 'folder');
        return `Updated ${count} path${count === 1 ? '' : 's'} from the index\n`;
    }
    gitFail(`error: pathspec '${target}' did not match any file(s) known to git`, 1);
}

function describePlace(repository: Repository): string {
    const {unfinished} = repository;
    return unfinished?.kind === 'rebase' && unfinished.branch
        ? `no branch, rebasing ${unfinished.branch}`
        : `HEAD detached at ${shortId(headId(repository)!)}`;
}

function branch(call: GitCall): string {
    const {repository, flags, options, values} = call;
    const {head} = repository;
    const current = 'branch' in head ? head.branch : undefined;
    if (flags.has('--show-current')) return current ? `${current}\n` : '';
    const upstream = options.get('-u');
    if (upstream !== undefined) {
        const name =
            values[0] ??
            current ??
            gitFail('fatal: could not set upstream of HEAD when it does not point to any branch');
        if (!repository.tracking.has(upstream))
            gitFail(`fatal: the requested upstream branch '${upstream}' does not exist`);
        repository.upstreams.set(name, upstream);
        return `branch '${name}' set up to track '${upstream}'.\n`;
    }
    if (flags.has('-d') || flags.has('-D')) {
        if (!values.length) gitFail('fatal: branch name required');
        return values
            .map(name => {
                const id = repository.branches.get(name) ?? gitFail(`error: branch '${name}' not found`, 1);
                if (name === current)
                    gitFail(`error: cannot delete branch '${name}' used by worktree at '${repository.root}'`, 1);
                const kept = [headId(repository), repository.tracking.get(repository.upstreams.get(name) ?? '')];
                if (!flags.has('-D') && !kept.some(other => other && isAncestor(repository, id, other))) {
                    gitFail(
                        `error: the branch '${name}' is not fully merged\nhint: If you are sure you want to delete it, run 'git branch -D ${name}'`,
                        1,
                    );
                }
                repository.branches.delete(name);
                repository.upstreams.delete(name);
                return `Deleted branch ${name} (was ${shortId(id)}).\n`;
            })
            .join('');
    }
    if (flags.has('-m') || flags.has('-M')) {
        const [from, to] = values.length > 1 ? values : [current ?? gitFail('fatal: branch name required'), values[0]];
        if (to === undefined) gitFail('fatal: branch name required');
        checkBranchName(to);
        if (repository.branches.has(to) && !flags.has('-M')) gitFail(`fatal: a branch named '${to}' already exists`);
        const id = repository.branches.get(from);
        if (id) repository.branches.set(to, id);
        else if (from !== current) gitFail(`fatal: no branch named '${from}'`);
        repository.branches.delete(from);
        const follows = repository.upstreams.get(from);
        if (follows) repository.upstreams.set(to, follows);
        repository.upstreams.delete(from);
        if (from === current) repository.head = {branch: to};
        return '';
    }
    if (values.length && !flags.has('--merged') && !flags.has('--no-merged')) {
        if (!headId(repository) && values.length < 2) gitFail(`fatal: not a valid object name: '${current}'`);
        createBranch(repository, values[0], values[1]);
        return '';
    }
    const base =
        flags.has('--merged') || flags.has('--no-merged')
            ? demandCommit(repository, values[0] ?? 'HEAD').id
            : undefined;
    const fits = ([, id]: [string, string]) => !base || isAncestor(repository, id, base) === flags.has('--merged');
    const local = flags.has('-r') ? [] : [...repository.branches].filter(fits).sort();
    const remote = flags.has('-r') || flags.has('-a') ? [...repository.tracking].filter(fits).sort() : [];
    const width = Math.max(0, ...local.map(item => item[0].length));
    const detail = (name: string, id: string) => {
        if (!flags.has('-v') && !flags.has('-vv')) return '';
        const found = countAhead(repository, name);
        const lost = !found && repository.upstreams.get(name);
        if (lost && flags.has('-vv') && !repository.tracking.has(lost)) {
            return `${' '.repeat(Math.max(width - name.length, 0))} ${shortId(id)} [${lost}: gone] ${titleOf(repository.commits.get(id)!)}`;
        }
        const parts = found
            ? [found.ahead && `ahead ${found.ahead}`, found.behind && `behind ${found.behind}`].filter(Boolean)
            : [];
        const follows =
            flags.has('-vv') && found
                ? [found.upstream, ...(parts.length ? [`: ${parts.join(', ')}`] : [])].join('')
                : parts.join(', ');
        return `${' '.repeat(Math.max(width - name.length, 0))} ${shortId(id)} ${follows ? `[${follows}] ` : ''}${titleOf(repository.commits.get(id)!)}`;
    };
    const lines = [
        ...(current || flags.has('-r') ? [] : [`* (${describePlace(repository)})`]),
        ...local.map(([name, id]) => `${name === current ? '*' : ' '} ${name}${detail(name, id)}`),
        ...remote.map(([name, id]) => `  ${flags.has('-a') ? 'remotes/' : ''}${name}${detail(name, id)}`),
    ];
    return lines.map(line => `${line}\n`).join('');
}

export const branchCommands: GitCommands = {
    branch: {
        usage: 'git branch [name] [-d name] [-m name] [-a] [-vv]',
        flags: [
            '-d|--delete',
            '-D',
            '-m|--move',
            '-M',
            '-a|--all',
            '-r|--remotes',
            '-vv',
            '-v|--verbose',
            '--show-current',
            '--merged',
            '--no-merged',
            '--list|-l',
        ],
        options: ['-u|--set-upstream-to'],
        run: branch,
    },
    switch: {
        usage: 'git switch [-c] <branch>',
        flags: ['--detach|-d'],
        options: ['-c|--create'],
        run: call => {
            const name = call.options.get('-c');
            if (name !== undefined) return startBranch(call, name);
            return switchTo(call, call.values[0] ?? gitFail('fatal: missing branch or commit argument'));
        },
    },
    checkout: {
        usage: 'git checkout [-b] <branch> | git checkout -- <path>',
        flags: ['--ours', '--theirs'],
        options: ['-b'],
        run: checkout,
    },
};
