/** Everything that joins, moves or repeats commits. */
import {type GitCall, type GitCommands} from './call.ts';
import type {Commit, Tree, Unfinished} from './model.ts';
import {
    addCommit,
    changedPaths,
    checkOutTree,
    demandCommit,
    findBase,
    findCommit,
    forceTree,
    gitFail,
    headId,
    headTree,
    historyOf,
    holdConflicts,
    isAncestor,
    mergeTrees,
    moveHead,
    shortId,
    titleOf,
} from './repository.ts';
import {demandClean, demandFinished, demandHead, placeName, switchTo} from './branches.ts';
import {showStat, showTotals, sortForGraph} from './show.ts';

/** Goes back to where the branch was before the merge, rebase, cherry-pick or revert. */
function abort({state, repository}: GitCall, kind: Unfinished['kind']): string {
    const {unfinished} = repository;
    if (unfinished?.kind !== kind) {
        gitFail(
            kind === 'merge'
                ? 'fatal: There is no merge to abort (MERGE_HEAD missing).'
                : `fatal: no ${kind} in progress`,
        );
    }
    forceTree(state, repository, repository.commits.get(unfinished.start)!.tree);
    if (unfinished.branch) repository.head = {branch: unfinished.branch};
    repository.unfinished = undefined;
    if (headId(repository) !== unfinished.start)
        moveHead(repository, unfinished.start, `${kind} (abort): returning to the start`);
    return '';
}

/** A merge of two histories; `pull` ends with it too. */
export function mergeCommit(call: GitCall, target: Commit, name: string, message?: string): string {
    const {state, repository, flags} = call;
    const id = headId(repository);
    if (!id) {
        checkOutTree(state, repository, target.tree, 'merge');
        moveHead(repository, target.id, `merge ${name}: Fast-forward`);
        return '';
    }
    if (isAncestor(repository, target.id, id)) return 'Already up to date.\n';
    const before = headTree(repository);
    const canMove = isAncestor(repository, id, target.id);
    if (canMove && !flags.has('--no-ff') && !flags.has('--squash')) {
        checkOutTree(state, repository, target.tree, 'merge');
        moveHead(repository, target.id, `merge ${name}: Fast-forward`);
        return `Updating ${shortId(id)}..${shortId(target.id)}\nFast-forward\n${showStat(before, target.tree)}`;
    }
    if (flags.has('--ff-only')) gitFail('fatal: Not possible to fast-forward, aborting.');
    const base = findBase(repository, id, target.id);
    if (!base && !flags.has('--allow-unrelated-histories')) gitFail('fatal: refusing to merge unrelated histories');
    const {tree, conflicts, output} = mergeTrees(base?.tree ?? new Map(), before, target.tree, {
        ours: 'HEAD',
        theirs: name,
    });
    checkOutTree(state, repository, tree, 'merge');
    holdConflicts(repository, conflicts);
    if (flags.has('--squash')) {
        if (conflicts.size) state.code = 1;
        return `${output}Squash commit -- not updating HEAD\n${
            conflicts.size ? '' : 'Automatic merge went well; stopped before committing as requested\n'
        }`;
    }
    const place = placeName(repository);
    const text =
        message ??
        `Merge ${repository.tracking.has(name) ? 'remote-tracking branch' : repository.branches.has(name) ? 'branch' : 'commit'} '${name}'${place === 'main' ? '' : ` into ${place}`}`;
    if (conflicts.size || flags.has('--no-commit')) {
        repository.unfinished = {kind: 'merge', commit: target.id, message: text, start: id};
        if (conflicts.size) state.code = 1;
        return (
            output +
            (conflicts.size
                ? 'Automatic merge failed; fix conflicts and then commit the result.\n'
                : 'Automatic merge went well; stopped before committing as requested\n')
        );
    }
    const made = addCommit(state, repository, {parents: [id, target.id], tree, message: text});
    moveHead(repository, made.id, `merge ${name}: Merge made by the 'ort' strategy.`);
    return `${output}Merge made by the 'ort' strategy.\n${showStat(before, tree)}`;
}

function merge(call: GitCall): string {
    const {repository, flags, options, values} = call;
    if (flags.has('--abort')) return abort(call, 'merge');
    if (flags.has('--continue')) {
        if (repository.unfinished?.kind !== 'merge')
            gitFail('fatal: There is no merge in progress (MERGE_HEAD missing).');
        return call.runGit(['commit']);
    }
    if (repository.unfinished)
        gitFail(
            'fatal: You have not concluded your merge (MERGE_HEAD exists).\nPlease, commit your changes before you merge.',
        );
    const name =
        values[0] ??
        repository.upstreams.get(placeName(repository)) ??
        gitFail('fatal: No remote for the current branch.');
    const target = findCommit(repository, name) ?? gitFail(`merge: ${name} - not something we can merge`, 1);
    return mergeCommit(call, target, name, options.get('-m'));
}

/** Repeats what a commit changed on top of the current one, or undoes it. */
function pick(call: GitCall, commit: Commit, kind: 'cherry-pick' | 'revert' | 'rebase', parent = 0) {
    const {state, repository} = call;
    const before: Tree = commit.parents[parent] ? repository.commits.get(commit.parents[parent])!.tree : new Map();
    const label = `${shortId(commit.id)} (${titleOf(commit)})`;
    const back = kind === 'revert';
    const merged = mergeTrees(back ? commit.tree : before, headTree(repository), back ? before : commit.tree, {
        ours: 'HEAD',
        theirs: back ? `parent of ${label}` : label,
    });
    checkOutTree(state, repository, merged.tree, kind);
    holdConflicts(repository, merged.conflicts);
    return merged;
}

const messageOf = (commit: Commit, kind: 'cherry-pick' | 'revert') =>
    kind === 'revert' ? `Revert "${titleOf(commit)}"\n\nThis reverts commit ${commit.id}.` : commit.message;

function repeat(call: GitCall, kind: 'cherry-pick' | 'revert'): string {
    const {state, repository, flags, options, values} = call;
    if (flags.has('--abort')) return abort(call, kind);
    if (flags.has('--continue')) {
        if (repository.unfinished?.kind !== kind) gitFail(`error: no ${kind} in progress`);
        return call.runGit(['commit']);
    }
    demandFinished(repository, kind);
    if (!values.length) gitFail(`usage: git ${kind} <commit>`, 129);
    const commits = values.flatMap(value => {
        const [, from, to] = /^(.+)\.\.(.+)$/.exec(value) ?? [];
        if (!from) return [findCommit(repository, value) ?? gitFail(`fatal: bad revision '${value}'`)];
        const known = new Set(historyOf(repository, demandCommit(repository, from).id).map(({id}) => id));
        return historyOf(repository, demandCommit(repository, to).id)
            .filter(({id}) => !known.has(id))
            .reverse();
    });
    let result = '';
    for (const commit of commits) {
        const parent = Number(options.get('-m') ?? 0);
        if (commit.parents.length > 1 && !parent) {
            gitFail(`error: commit ${commit.id} is a merge but no -m option was given.\nfatal: ${kind} failed`);
        }
        const start = demandHead(repository).id;
        const before = headTree(repository);
        const {tree, conflicts, output} = pick(call, commit, kind, Math.max(parent - 1, 0));
        const message = messageOf(commit, kind);
        result += output;
        if (flags.has('--no-commit')) continue;
        if (conflicts.size) {
            repository.unfinished = {kind, commit: commit.id, message, start};
            state.code = 1;
            return (
                `${result}error: could not ${kind === 'revert' ? 'revert' : 'apply'} ${shortId(commit.id)}... ${titleOf(commit)}\n` +
                `hint: After resolving the conflicts, mark them with\nhint: "git add/rm <pathspec>", then run\nhint: "git ${kind} --continue".\n` +
                `hint: To abort and get back to the state before "git ${kind}",\nhint: run "git ${kind} --abort".\n`
            );
        }
        if (!changedPaths(before, tree).length) {
            state.code = 1;
            return `${result}The previous cherry-pick is now empty: these changes are already here.\n`;
        }
        const made = addCommit(state, repository, {
            parents: [start],
            tree,
            message,
            author: kind === 'cherry-pick' ? commit.author : undefined,
        });
        moveHead(repository, made.id, `${kind}: ${titleOf(made)}`);
        result += `[${'branch' in repository.head ? repository.head.branch : 'detached HEAD'} ${shortId(made.id)}] ${titleOf(made)}\n${showTotals(before, tree)}`;
    }
    return result;
}

/** Applies the commits a rebase still has; stops at the first conflict. */
function continueRebase(call: GitCall, output = ''): string {
    const {state, repository} = call;
    const plan = repository.unfinished!;
    while (plan.left!.length) {
        const commit = repository.commits.get(plan.left!.shift()!)!;
        plan.commit = commit.id;
        plan.message = commit.message;
        const start = headId(repository)!;
        const {tree, conflicts, output: details} = pick(call, commit, 'rebase');
        output += details;
        if (conflicts.size) {
            state.code = 1;
            return (
                `${output}error: could not apply ${shortId(commit.id)}... ${titleOf(commit)}\n` +
                'hint: Resolve all conflicts manually, mark them as resolved with\n' +
                'hint: "git add/rm <conflicted_files>", then run "git rebase --continue".\n' +
                'hint: You can instead skip this commit: run "git rebase --skip".\n' +
                'hint: To abort and get back to the state before "git rebase", run "git rebase --abort".\n'
            );
        }
        if (!changedPaths(repository.commits.get(start)!.tree, tree).length) {
            output += `dropping ${commit.id} ${titleOf(commit)} -- patch contents already upstream\n`;
            continue;
        }
        const made = addCommit(state, repository, {
            parents: [start],
            tree,
            message: commit.message,
            author: commit.author,
        });
        moveHead(repository, made.id, `rebase (pick): ${titleOf(made)}`);
    }
    const id = headId(repository)!;
    repository.unfinished = undefined;
    if (plan.branch) {
        repository.branches.set(plan.branch, id);
        repository.head = {branch: plan.branch};
        repository.log.unshift({commit: id, note: `rebase (finish): returning to refs/heads/${plan.branch}`});
    }
    return `${output}Successfully rebased and updated ${plan.branch ? `refs/heads/${plan.branch}` : 'detached HEAD'}.\n`;
}

/** Moves the commits of the current branch on top of another one. */
export function rebaseOnto(call: GitCall, upstream: Commit, onto: Commit = upstream): string {
    const {state, repository} = call;
    demandClean(call, 'rebase');
    const start = demandHead(repository).id;
    const known = new Set(historyOf(repository, upstream.id).map(({id}) => id));
    const own = sortForGraph(historyOf(repository, start).filter(({id}) => !known.has(id)));
    const left = own
        .filter(({parents}) => parents.length < 2)
        .reverse()
        .map(({id}) => id);
    if (onto === upstream && isAncestor(repository, upstream.id, start) && own.length === left.length) {
        return `Current branch ${placeName(repository)} is up to date.\n`;
    }
    const branchName = 'branch' in repository.head ? repository.head.branch : undefined;
    checkOutTree(state, repository, onto.tree, 'rebase');
    repository.head = {commit: onto.id};
    repository.log.unshift({commit: onto.id, note: `rebase (start): checkout ${shortId(onto.id)}`});
    repository.unfinished = {
        kind: 'rebase',
        commit: start,
        message: '',
        start,
        left,
        branch: branchName,
        onto: onto.id,
    };
    return continueRebase(call);
}

/** Records the resolved commit of a stopped cherry-pick, revert or rebase. */
export function finishPicking(call: GitCall, message: string): string {
    const {state, repository} = call;
    const plan = repository.unfinished!;
    const parent = headId(repository)!;
    const before = headTree(repository);
    const source = repository.commits.get(plan.commit)!;
    const made = addCommit(state, repository, {
        parents: [parent],
        tree: repository.index,
        message,
        author: plan.kind === 'revert' ? undefined : source.author,
    });
    moveHead(repository, made.id, `${plan.kind}${plan.kind === 'rebase' ? ' (continue)' : ''}: ${titleOf(made)}`);
    if (plan.kind !== 'rebase') repository.unfinished = undefined;
    const place = 'branch' in repository.head ? repository.head.branch : 'detached HEAD';
    return `[${place} ${shortId(made.id)}] ${titleOf(made)}\n${showTotals(before, made.tree)}`;
}

function rebase(call: GitCall): string {
    const {state, repository, flags, options, values} = call;
    if (flags.has('-i')) {
        gitFail(
            'hint: this terminal has no editor for the list of commits.\nhint: Join the last commits with "git reset --soft HEAD~2" and a new commit.',
        );
    }
    if (flags.has('--abort')) return abort(call, 'rebase');
    if (flags.has('--continue') || flags.has('--skip')) {
        if (repository.unfinished?.kind !== 'rebase') gitFail('fatal: no rebase in progress');
        if (flags.has('--skip')) {
            forceTree(state, repository, headTree(repository));
            return continueRebase(call);
        }
        if (repository.conflicts.size) {
            state.code = 1;
            return `${[...repository.conflicts.keys()].map(path => `${path}: needs merge\n`).join('')}You must edit all merge conflicts and then\nmark them as resolved using git add\n`;
        }
        const hasChanges = changedPaths(headTree(repository), repository.index).length > 0;
        return continueRebase(call, hasChanges ? finishPicking(call, repository.unfinished.message) : '');
    }
    demandFinished(repository, 'rebase');
    const current = 'branch' in repository.head ? repository.head.branch : '';
    const name = values[0] ?? repository.upstreams.get(current);
    if (!name)
        gitFail(
            'There is no tracking information for the current branch.\nPlease specify which branch you want to rebase against.',
            1,
        );
    const upstream = findCommit(repository, name) ?? gitFail(`fatal: invalid upstream '${name}'`);
    const onto = options.get('--onto');
    if (values[1]) {
        demandClean(call, 'rebase');
        switchTo(call, values[1]);
    }
    return rebaseOnto(call, upstream, onto === undefined ? undefined : demandCommit(repository, onto));
}

export const historyCommands: GitCommands = {
    merge: {
        usage: 'git merge [--no-ff] [--squash] <branch> | git merge --abort',
        flags: [
            '--no-ff',
            '--ff-only',
            '--squash',
            '--abort',
            '--continue',
            '--no-commit',
            '--no-edit',
            '--allow-unrelated-histories',
        ],
        options: ['-m'],
        run: merge,
    },
    rebase: {
        usage: 'git rebase [--onto <base>] <branch> | git rebase --continue|--skip|--abort',
        flags: ['--continue', '--skip', '--abort', '-i|--interactive'],
        options: ['--onto'],
        run: rebase,
    },
    'cherry-pick': {
        usage: 'git cherry-pick <commit>',
        flags: ['--continue', '--abort', '--no-commit|-n'],
        options: ['-m'],
        run: call => repeat(call, 'cherry-pick'),
    },
    revert: {
        usage: 'git revert [--no-edit] <commit>',
        flags: ['--continue', '--abort', '--no-edit', '--no-commit|-n'],
        options: ['-m'],
        run: call => repeat(call, 'revert'),
    },
};
