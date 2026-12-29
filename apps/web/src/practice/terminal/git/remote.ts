/** The other copy of the repository: fetch, pull and push. */
import {baseName, isFolder, resolvePath} from '../computer.ts';
import type {GitCall, GitCommands} from './call.ts';
import {initRepository} from './changes.ts';
import {mergeCommit, rebaseOnto} from './history.ts';
import type {RemoteRepository, Repository} from './model.ts';
import {
    checkOutTree,
    demandCommit,
    findCommit,
    gitFail,
    headId,
    historyOf,
    isAncestor,
    moveHead,
    readSetting,
    shortId,
} from './repository.ts';

function findRemote({state}: Pick<GitCall, 'state'>, address: string): RemoteRepository {
    return (
        state.git.remotes.get(address.replace(/\/$/, '')) ??
        gitFail(
            `fatal: '${address}' does not appear to be a git repository\nfatal: Could not read from remote repository.\n\n` +
                'Please make sure you have the correct access rights\nand the repository exists.',
        )
    );
}

const addressOf = (repository: Repository, name: string) =>
    repository.remotes.get(name) ?? gitFail(`fatal: '${name}' does not appear to be a git repository`);

function copyCommits(from: Repository, to: Repository, id: string) {
    for (const commit of historyOf(from, id)) to.commits.set(commit.id, commit);
}

/** Looks at the remote and moves `origin/...`; local branches stay where they are. */
function fetchAll(call: GitCall, name: string, prune = false): string {
    const {repository} = call;
    const address = addressOf(repository, name);
    const remote = findRemote(call, address);
    const rows: string[] = [];
    for (const [branch, id] of remote.branches) {
        const mark = `${name}/${branch}`;
        const known = repository.tracking.get(mark);
        if (known === id) continue;
        copyCommits(remote, repository, id);
        repository.tracking.set(mark, id);
        const forced = known !== undefined && !isAncestor(repository, known, id);
        rows.push(
            known === undefined
                ? ` * [new branch]      ${branch.padEnd(10)} -> ${mark}`
                : ` ${forced ? '+' : ' '} ${shortId(known)}${forced ? '...' : '..'}${shortId(id)}  ${branch.padEnd(10)} -> ${mark}${forced ? '  (forced update)' : ''}`,
        );
    }
    for (const [tag, value] of remote.tags) {
        if (repository.tags.has(tag) || !repository.commits.has(value.commit)) continue;
        repository.tags.set(tag, value);
        rows.push(` * [new tag]         ${tag.padEnd(10)} -> ${tag}`);
    }
    if (prune)
        for (const mark of repository.tracking.keys()) {
            if (!mark.startsWith(`${name}/`) || remote.branches.has(mark.slice(name.length + 1))) continue;
            repository.tracking.delete(mark);
            rows.push(` - [deleted]         (none)     -> ${mark}`);
        }
    return rows.length ? `From ${address}\n${rows.map(row => `${row}\n`).join('')}` : '';
}

function pull(call: GitCall): string {
    const {state, repository, flags, values} = call;
    const {head, unfinished} = repository;
    if (unfinished) gitFail('error: Pulling is not possible because you have unmerged files.');
    const branch = 'branch' in head ? head.branch : gitFail('You are not currently on a branch.', 1);
    const [remote, name] = values;
    const mark = name ? `${remote}/${name}` : repository.upstreams.get(branch);
    const output = fetchAll(call, remote ?? mark?.split('/')[0] ?? 'origin');
    if (!mark) {
        gitFail(
            'There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.\n\n' +
                `    git branch --set-upstream-to=origin/<branch> ${branch}\n`,
            1,
        );
    }
    const target = findCommit(repository, mark) ?? gitFail(`fatal: couldn't find remote ref ${name ?? branch}`);
    const own = headId(repository);
    const apart = own && !isAncestor(repository, own, target.id) && !isAncestor(repository, target.id, own);
    const wanted = readSetting(state, repository, 'pull.rebase');
    const rebase = flags.has('--rebase') || (wanted === 'true' && !flags.has('--no-rebase'));
    if (rebase && apart) return output + rebaseOnto(call, target);
    if (apart && !flags.has('--no-rebase') && wanted === undefined && !flags.has('--ff-only')) {
        gitFail(
            `${output}hint: You have divergent branches and need to specify how to reconcile them.\n` +
                'hint: You can do so by running one of the following commands:\nhint:\n' +
                'hint:   git pull --no-rebase  # merge\nhint:   git pull --rebase     # rebase\nhint:   git pull --ff-only    # fast-forward only\n' +
                'fatal: Need to specify how to reconcile divergent branches.',
        );
    }
    const address = addressOf(repository, mark.split('/')[0]);
    return (
        output + mergeCommit(call, target, mark, `Merge branch '${mark.slice(mark.indexOf('/') + 1)}' of ${address}`)
    );
}

function push(call: GitCall): string {
    const {state, repository, flags, values} = call;
    const current = 'branch' in repository.head ? repository.head.branch : undefined;
    const [name = 'origin', ...refs] = values;
    const address = addressOf(repository, name);
    const remote = findRemote(call, address);
    const upstream = current && repository.upstreams.get(current);
    if (!refs.length && !flags.has('--tags')) {
        if (!current) gitFail('fatal: You are not currently on a branch.');
        if (!upstream && !flags.has('-u')) {
            gitFail(
                `fatal: The current branch ${current} has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n` +
                    `    git push --set-upstream origin ${current}\n`,
            );
        }
        refs.push(current);
    }
    const rows: string[] = [];
    const notes: string[] = [];
    let hint = '';
    for (const ref of refs) {
        const [from, to = from] =
            ref === 'HEAD' ? [ref, current ?? gitFail('fatal: HEAD is not a branch')] : ref.split(':');
        if (flags.has('--delete') || !from) {
            if (!remote.branches.delete(to)) gitFail(`error: unable to delete '${to}': remote ref does not exist`, 1);
            repository.tracking.delete(`${name}/${to}`);
            rows.push(` - [deleted]         ${to}`);
            continue;
        }
        const tag = repository.tags.get(from);
        if (tag && !repository.branches.has(from)) {
            copyCommits(repository, remote, tag.commit);
            remote.tags.set(from, tag);
            rows.push(` * [new tag]         ${from} -> ${from}`);
            continue;
        }
        const commit = findCommit(repository, from);
        if (!commit)
            gitFail(
                `error: src refspec ${from} does not match any\nerror: failed to push some refs to '${address}'`,
                1,
            );
        const known = remote.branches.get(to);
        const mark = `${name}/${to}`;
        const reject = (reason: string, text: string) => {
            rows.push(` ! [rejected]        ${from} -> ${to} (${reason})`);
            hint ||= text;
        };
        if (known !== commit.id) {
            if (remote.closed.includes(to) && known !== undefined) {
                rows.push(` ! [remote rejected] ${from} -> ${to} (protected branch hook declined)`);
                hint = `remote: error: Changes must be made through a pull request.\n`;
                continue;
            }
            const isNext =
                known === undefined || (repository.commits.has(known) && isAncestor(repository, known, commit.id));
            if (flags.has('--force-with-lease') && known !== repository.tracking.get(mark)) {
                reject('stale info', '');
                continue;
            }
            if (!isNext && !flags.has('--force') && !flags.has('--force-with-lease')) {
                const unseen = !repository.commits.has(known);
                reject(
                    unseen ? 'fetch first' : 'non-fast-forward',
                    unseen
                        ? "hint: Updates were rejected because the remote contains work that you do not\nhint: have locally. If you want to integrate the remote changes, use\nhint: 'git pull' before pushing again.\n"
                        : "hint: Updates were rejected because the tip of your current branch is behind\nhint: its remote counterpart. If you want to integrate the remote changes,\nhint: use 'git pull' before pushing again.\n",
                );
                continue;
            }
            const {output, passed} = call.runHook('pre-push');
            notes.push(output);
            if (!passed) gitFail(`${output}error: failed to push some refs to '${address}'`, 1);
            copyCommits(repository, remote, commit.id);
            remote.branches.set(to, commit.id);
            rows.push(
                known === undefined
                    ? ` * [new branch]      ${from} -> ${to}`
                    : ` ${isNext ? ' ' : '+'} ${shortId(known)}${isNext ? '..' : '...'}${shortId(commit.id)}  ${from} -> ${to}${isNext ? '' : ' (forced update)'}`,
            );
        }
        repository.tracking.set(mark, commit.id);
        if (flags.has('-u')) {
            repository.upstreams.set(from === 'HEAD' ? to : from, mark);
            notes.push(`branch '${to}' set up to track '${mark}'.\n`);
        }
    }
    if (flags.has('--tags'))
        for (const [tag, value] of repository.tags) {
            if (remote.tags.has(tag)) continue;
            copyCommits(repository, remote, value.commit);
            remote.tags.set(tag, value);
            rows.push(` * [new tag]         ${tag} -> ${tag}`);
        }
    const failed = rows.some(row => row.startsWith(' !'));
    if (failed) state.code = 1;
    if (!rows.length) return `Everything up-to-date\n${notes.join('')}`;
    return (
        (hint.startsWith('remote:') ? hint : '') +
        `To ${address}\n${rows.map(row => `${row}\n`).join('')}${notes.join('')}` +
        (failed ? `error: failed to push some refs to '${address}'\n${hint.startsWith('remote:') ? '' : hint}` : '')
    );
}

function clone(call: GitCall): string {
    const {state, values} = call;
    const [address, folder = baseName((address ?? '').replace(/\/$/, '')).replace(/\.git$/, '')] = values;
    if (!address) gitFail('fatal: You must specify a repository to clone.', 129);
    const remote = findRemote(call, address);
    const root = resolvePath(state, folder);
    if (
        state.files.has(root) &&
        (!isFolder(state, root) || [...state.files.keys()].some(path => path.startsWith(`${root}/`)))
    ) {
        gitFail(`fatal: destination path '${folder}' already exists and is not an empty directory.`);
    }
    const branch = 'branch' in remote.head ? remote.head.branch : 'main';
    const repository = initRepository(state, root, branch);
    repository.remotes.set('origin', address);
    const inside = {...call, repository};
    fetchAll(inside, 'origin');
    const tip = remote.branches.get(branch);
    if (tip) {
        checkOutTree(state, repository, demandCommit(repository, tip).tree, 'clone');
        moveHead(repository, tip, `clone: from ${address}`);
    }
    repository.upstreams.set(branch, `origin/${branch}`);
    return `Cloning into '${folder}'...\n${tip ? '' : 'warning: You appear to have cloned an empty repository.\n'}`;
}

export const remoteCommands: GitCommands = {
    clone: {usage: 'git clone <address> [folder]', anywhere: true, run: clone},
    remote: {
        usage: 'git remote [-v] | git remote add|remove|set-url <name> [address]',
        flags: ['-v|--verbose'],
        run: ({repository, flags, values}) => {
            const [action, name, address] = values;
            if (action === undefined) {
                return [...repository.remotes]
                    .map(([key, url]) =>
                        flags.has('-v') ? `${key}\t${url} (fetch)\n${key}\t${url} (push)\n` : `${key}\n`,
                    )
                    .join('');
            }
            if (name === undefined) gitFail('usage: git remote add <name> <address>', 129);
            if (action === 'add') {
                if (!address) gitFail('usage: git remote add <name> <address>', 129);
                if (repository.remotes.has(name)) gitFail(`error: remote ${name} already exists.`, 3);
                repository.remotes.set(name, address);
                return '';
            }
            if (!repository.remotes.has(name)) gitFail(`error: No such remote: '${name}'`, 2);
            if (action === 'get-url') return `${repository.remotes.get(name)}\n`;
            if (action === 'set-url' && address) repository.remotes.set(name, address);
            else if (action === 'remove' || action === 'rm') {
                repository.remotes.delete(name);
                for (const mark of repository.tracking.keys())
                    if (mark.startsWith(`${name}/`)) repository.tracking.delete(mark);
                for (const [branch, mark] of repository.upstreams)
                    if (mark.startsWith(`${name}/`)) repository.upstreams.delete(branch);
            } else gitFail(`error: unknown subcommand: \`${action}' in this terminal`, 129);
            return '';
        },
    },
    fetch: {
        usage: 'git fetch [--prune] [remote]',
        flags: ['--prune|-p', '--all'],
        run: call => fetchAll(call, call.values[0] ?? 'origin', call.flags.has('--prune')),
    },
    pull: {
        usage: 'git pull [--rebase|--no-rebase|--ff-only]',
        flags: ['--rebase|-r', '--no-rebase', '--ff-only'],
        run: pull,
    },
    push: {
        usage: 'git push [-u] [origin] [branch] [--tags] [--force-with-lease] [--delete]',
        flags: ['-u|--set-upstream', '--force|-f', '--force-with-lease', '--tags', '--delete|-d'],
        run: push,
    },
};
