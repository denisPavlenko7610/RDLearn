/** What Git prints: the state of the folder, changes and history. */
import {isInside} from '../computer.ts';
import {matchPaths, showPath, type GitCall, type GitCommands} from './call.ts';
import type {Commit, Repository, Tree} from './model.ts';
import {
    changedPaths,
    demandCommit,
    findBase,
    findUntracked,
    gitFail,
    hash,
    headId,
    headTree,
    historyOf,
    readWorkTree,
    shortId,
    titleOf,
} from './repository.ts';
import {countChanges, diffText, matchLines, splitLines} from './text-lines.ts';

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** The moment of a commit; the pretend clock starts on a Monday morning. */
const timeOf = (commit: Commit) => new Date(Date.UTC(2026, 0, 12, 9, 0) + commit.time * 47 * 60_000);
const showDate = (commit: Commit) => {
    const [day, date, month, year, time] = timeOf(commit).toUTCString().replace(',', '').split(' ');
    return `${day} ${month} ${Number(date)} ${time} ${year} +0000`;
};

/** Names of the branches and tags that stand on a commit. */
function showNames(repository: Repository, id: string): string {
    const {head} = repository;
    const branches = [...repository.branches].filter(item => item[1] === id).map(item => item[0]);
    const current = 'branch' in head ? head.branch : undefined;
    const names = [
        ...(headId(repository) === id ? [current ? `HEAD -> ${current}` : 'HEAD'] : []),
        ...[...repository.tags].filter(item => item[1].commit === id).map(item => `tag: ${item[0]}`),
        ...[...repository.tracking].filter(item => item[1] === id).map(item => item[0]),
        ...branches.filter(name => name !== current),
    ];
    return names.length ? ` (${names.join(', ')})` : '';
}

/** New files that repeat a deleted one, at least by half: the new path and the old one. */
export function findRenames(before: Tree, after: Tree): Map<string, string> {
    const paths = changedPaths(before, after);
    const gone = new Set(paths.filter(path => !after.has(path)));
    const found = new Map<string, string>();
    for (const path of paths.filter(item => !before.has(item))) {
        const [best] = [...gone]
            .map(from => ({from, same: similarity(before.get(from)!, after.get(path)!)}))
            .filter(({same}) => same >= 50)
            .sort((a, b) => b.same - a.same);
        if (!best) continue;
        found.set(path, best.from);
        gone.delete(best.from);
    }
    return found;
}

/** The part of the longer text that both have, in percent. */
function similarity(before: string, after: string): number {
    if (before === after) return before ? 100 : 0;
    const {removed} = countChanges(before, after);
    const total = splitLines(before).length;
    return Math.floor(((total - removed) * 100) / Math.max(total, splitLines(after).length));
}

interface Change {
    path: string;
    from: string;
    old?: string;
    now?: string;
}

/** What differs between two commits, a renamed file being one change. */
function listChanges(before: Tree, after: Tree): Change[] {
    const renames = findRenames(before, after);
    const moved = new Set(renames.values());
    return changedPaths(before, after)
        .filter(path => !moved.has(path))
        .map(path => {
            const from = renames.get(path) ?? path;
            return {path, from, old: before.get(from), now: after.get(path)};
        });
}

export function showStat(before: Tree, after: Tree, withModes = true): string {
    const changes = listChanges(before, after).map(({path, from, old = '', now = ''}) => ({
        name: from === path ? path : `${from} => ${path}`,
        ...countChanges(old, now),
    }));
    if (!changes.length) return '';
    const width = Math.max(...changes.map(({name}) => name.length));
    return (
        changes
            .map(({name, added, removed}) => {
                const signs = '+'.repeat(Math.min(added, 20)) + '-'.repeat(Math.min(removed, 20));
                return ` ${name.padEnd(width)} | ${added + removed} ${signs}`.trimEnd() + '\n';
            })
            .join('') + showTotals(before, after, withModes)
    );
}

/** ` 2 files changed, 3 insertions(+)` and the files that appeared, moved or went away. */
export function showTotals(before: Tree, after: Tree, withModes = true): string {
    const changes = listChanges(before, after);
    const counts = changes.map(({old = '', now = ''}) => countChanges(old, now));
    const added = counts.reduce((sum, item) => sum + item.added, 0);
    const removed = counts.reduce((sum, item) => sum + item.removed, 0);
    const modes = changes.map(({path, from, old, now}) => {
        if (from !== path) return ` rename ${from} => ${path} (${similarity(old!, now!)}%)\n`;
        return old !== undefined && now !== undefined
            ? ''
            : ` ${old === undefined ? 'create' : 'delete'} mode 100644 ${path}\n`;
    });
    return (
        ` ${plural(changes.length, 'file')} changed` +
        (added || !removed ? `, ${plural(added, 'insertion')}(+)` : '') +
        (removed || !added ? `, ${plural(removed, 'deletion')}(-)` : '') +
        `\n${withModes ? modes.join('') : ''}`
    );
}

function showDiff(before: Tree, after: Tree): string {
    const blob = (text: string | undefined) => (text === undefined ? '0000000' : hash(text).slice(0, 7));
    return listChanges(before, after)
        .map(({path, from, old, now}) => {
            const mode = old === undefined ? 'new' : now === undefined ? 'deleted' : undefined;
            const lines = diffText(old ?? '', now ?? '');
            return (
                `diff --git a/${from} b/${path}\n` +
                (mode ? `${mode} file mode 100644\n` : '') +
                (from === path
                    ? ''
                    : `similarity index ${similarity(old!, now!)}%\nrename from ${from}\nrename to ${path}\n`) +
                (old === now ? '' : `index ${blob(old)}..${blob(now)}${mode ? '' : ' 100644'}\n`) +
                (lines
                    ? `--- ${old === undefined ? '/dev/null' : `a/${from}`}\n+++ ${now === undefined ? '/dev/null' : `b/${path}`}\n`
                    : '') +
                lines
            );
        })
        .join('');
}

/** Only these files of a commit. */
const keepPaths = (tree: Tree, paths: readonly string[]): Tree =>
    new Map([...tree].filter(([path]) => paths.includes(path)));

const parentTree = (repository: Repository, commit: Commit): Tree =>
    commit.parents.length ? repository.commits.get(commit.parents[0])!.tree : new Map();

/** How far a branch went from the one it follows. */
export function countAhead(repository: Repository, branch: string) {
    const upstream = repository.upstreams.get(branch);
    const [mine, other] = [repository.branches.get(branch), upstream && repository.tracking.get(upstream)];
    if (!upstream || !mine || !other) return undefined;
    const known = (id: string) => new Set(historyOf(repository, id).map(commit => commit.id));
    const [ours, theirs] = [known(mine), known(other)];
    return {
        upstream,
        ahead: [...ours].filter(id => !theirs.has(id)).length,
        behind: [...theirs].filter(id => !ours.has(id)).length,
    };
}

function showTracking(repository: Repository): string {
    const {head} = repository;
    const found = 'branch' in head ? countAhead(repository, head.branch) : undefined;
    if (!found) return '';
    const {upstream, ahead, behind} = found;
    if (ahead && behind) {
        return (
            `Your branch and '${upstream}' have diverged,\nand have ${ahead} and ${behind} different commits each, respectively.\n` +
            '  (use "git pull" if you want to integrate the remote branch with yours)\n\n'
        );
    }
    if (ahead) {
        return `Your branch is ahead of '${upstream}' by ${plural(ahead, 'commit')}.\n  (use "git push" to publish your local commits)\n\n`;
    }
    if (behind) {
        return `Your branch is behind '${upstream}' by ${plural(behind, 'commit')}, and can be fast-forwarded.\n  (use "git pull" to update your local branch)\n\n`;
    }
    return `Your branch is up to date with '${upstream}'.\n\n`;
}

/** A folder without a single known file is named once. */
function foldUntracked(repository: Repository, paths: readonly string[]): string[] {
    const known = [...repository.index.keys()];
    const names = paths.map(path => {
        const parts = path.split('/');
        for (let depth = 1; depth < parts.length; depth++) {
            const folder = parts.slice(0, depth).join('/');
            if (!known.some(item => isInside(item, folder))) return `${folder}/`;
        }
        return path;
    });
    return [...new Set(names)];
}

export function readChanges(call: Pick<GitCall, 'state' | 'repository'>) {
    const {state, repository} = call;
    const head = headTree(repository);
    const files = readWorkTree(state, repository);
    const free = (path: string) => !repository.conflicts.has(path);
    return {
        head,
        files,
        staged: changedPaths(head, repository.index).filter(free),
        edited: [...repository.index.keys()]
            .filter(free)
            .filter(path => files.get(path) !== repository.index.get(path)),
        untracked: findUntracked(state, repository),
    };
}

const kindOf = (before: Tree, after: Tree, path: string) =>
    !before.has(path) ? 'new file' : !after.has(path) ? 'deleted' : 'modified';

const conflictKind = ({ours, theirs}: {ours?: string; theirs?: string}) =>
    ours === undefined ? 'deleted by us' : theirs === undefined ? 'deleted by them' : 'both modified';

const advice = {
    merge: 'You have unmerged paths.\n  (fix conflicts and run "git commit")\n  (use "git merge --abort" to abort the merge)\n',
    rebase: '  (fix conflicts and then run "git rebase --continue")\n  (use "git rebase --skip" to skip this patch)\n  (use "git rebase --abort" to check out the original branch)\n',
    'cherry-pick':
        '  (fix conflicts and run "git cherry-pick --continue")\n  (use "git cherry-pick --abort" to cancel the cherry-pick operation)\n',
    revert: '  (fix conflicts and run "git revert --continue")\n  (use "git revert --abort" to cancel the revert operation)\n',
};

export function showStatus(call: GitCall): string {
    const {repository} = call;
    const {head: place, unfinished} = repository;
    const {head, files, staged, edited, untracked} = readChanges(call);
    const show = (path: string) => showPath(call, path);
    const entry = (kind: string, path: string) => `\t${`${kind}:`.padEnd(12)}${show(path)}\n`;
    let output =
        'branch' in place
            ? `On branch ${place.branch}\n`
            : unfinished?.kind === 'rebase'
              ? `interactive rebase in progress; onto ${shortId(unfinished.onto!)}\nYou are currently rebasing branch '${unfinished.branch}' on '${shortId(unfinished.onto!)}'.\n`
              : `HEAD detached at ${shortId(place.commit)}\n`;
    output += showTracking(repository);
    if (!headId(repository)) output += '\nNo commits yet\n\n';
    if (unfinished) {
        if (unfinished.kind === 'cherry-pick' || unfinished.kind === 'revert')
            output += `You are currently ${unfinished.kind === 'revert' ? 'reverting' : 'cherry-picking'} commit ${shortId(unfinished.commit)}.\n`;
        output +=
            repository.conflicts.size || unfinished.kind !== 'merge'
                ? advice[unfinished.kind] + '\n'
                : 'All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)\n\n';
    }
    if (staged.length) {
        const renamed = findRenames(head, repository.index);
        output += 'Changes to be committed:\n';
        if (!unfinished)
            output += `  (use "git ${headId(repository) ? 'restore --staged' : 'rm --cached'} <file>..." to unstage)\n`;
        output += staged
            .filter(path => ![...renamed.values()].includes(path))
            .map(path =>
                renamed.has(path)
                    ? `\trenamed:    ${show(renamed.get(path)!)} -> ${show(path)}\n`
                    : entry(kindOf(head, repository.index, path), path),
            )
            .join('');
        output += '\n';
    }
    if (repository.conflicts.size) {
        const deleted = [...repository.conflicts.values()].some(item => conflictKind(item) !== 'both modified');
        const how = deleted ? '"git add/rm <file>..." as appropriate' : '"git add <file>..."';
        output += `Unmerged paths:\n  (use ${how} to mark resolution)\n`;
        output += [...repository.conflicts]
            .map(([path, item]) => `\t${`${conflictKind(item)}:`.padEnd(17)}${show(path)}\n`)
            .join('');
        output += '\n';
    }
    if (edited.length) {
        output +=
            'Changes not staged for commit:\n  (use "git add <file>..." to update what will be committed)\n' +
            '  (use "git restore <file>..." to discard changes in working directory)\n';
        output += edited.map(path => entry(kindOf(repository.index, files, path), path)).join('') + '\n';
    }
    if (untracked.length) {
        output += 'Untracked files:\n  (use "git add <file>..." to include in what will be committed)\n';
        output += foldUntracked(repository, untracked)
            .map(path => `\t${showPath(call, path)}\n`)
            .join('');
        output += '\n';
    }
    if (!staged.length) {
        if (edited.length || repository.conflicts.size)
            output += 'no changes added to commit (use "git add" and/or "git commit -a")\n';
        else if (untracked.length)
            output += 'nothing added to commit but untracked files present (use "git add" to track)\n';
        else if (!unfinished)
            output += headId(repository)
                ? 'nothing to commit, working tree clean\n'
                : 'nothing to commit (create/copy files and use "git add" to track)\n';
    }
    return output.replace(/\n\n$/, '\n');
}

function showShortStatus(call: GitCall): string {
    const {repository} = call;
    const {head, files, staged, edited, untracked} = readChanges(call);
    const letter = (before: Tree, after: Tree, path: string) =>
        ({'new file': 'A', deleted: 'D', modified: 'M'})[kindOf(before, after, path)];
    const known = [...new Set([...staged, ...edited])].sort().map(path => {
        const first = staged.includes(path) ? letter(head, repository.index, path) : ' ';
        const second = edited.includes(path) ? letter(repository.index, files, path) : ' ';
        return `${first}${second} ${showPath(call, path)}\n`;
    });
    return [
        ...[...repository.conflicts.keys()].map(path => `UU ${showPath(call, path)}\n`),
        ...known,
        ...foldUntracked(repository, untracked).map(path => `?? ${showPath(call, path)}\n`),
    ].join('');
}

export const showOneLine = (repository: Repository, commit: Commit) =>
    `${shortId(commit.id)}${showNames(repository, commit.id)} ${titleOf(commit)}`;

export function showCommit(repository: Repository, commit: Commit): string[] {
    return [
        `commit ${commit.id}${showNames(repository, commit.id)}`,
        ...(commit.parents.length > 1 ? [`Merge: ${commit.parents.map(shortId).join(' ')}`] : []),
        `Author: ${commit.author}`,
        `Date:   ${showDate(commit)}`,
        '',
        ...commit.message.split('\n').map(line => (line ? `    ${line}` : '')),
    ];
}

/** Children before parents, one branch after another: lines of the graph cross less. */
export function sortForGraph(commits: readonly Commit[]): Commit[] {
    const known = new Map(commits.map(commit => [commit.id, commit]));
    const children = new Map<string, number>();
    for (const {parents} of commits) for (const id of parents) children.set(id, (children.get(id) ?? 0) + 1);
    const ready = commits.filter(({id}) => !children.has(id)).reverse();
    const sorted: Commit[] = [];
    for (let commit = ready.pop(); commit; commit = ready.pop()) {
        sorted.push(commit);
        for (const id of commit.parents) {
            children.set(id, children.get(id)! - 1);
            const parent = known.get(id);
            if (parent && !children.get(id)) ready.push(parent);
        }
    }
    return sorted;
}

/** Draws branches on the left of the history: `*` is a commit, lines lead to its parents. */
function drawGraph(commits: readonly Commit[], show: (commit: Commit) => string[]): string {
    const lanes: string[] = [];
    const rows: string[] = [];
    const bars = (from = 0) => lanes.slice(from).map(() => '| ');
    for (const commit of sortForGraph(commits)) {
        const known = lanes.indexOf(commit.id);
        const lane = known < 0 ? lanes.push(commit.id) - 1 : known;
        const [first, ...rest] = show(commit);
        const [parent, second] = commit.parents.filter(id => commits.some(item => item.id === id));
        const point = second === undefined ? '* ' : '*   ';
        rows.push(lanes.map((_, index) => (index === lane ? point : '| ')).join('') + first);
        if (parent === undefined) lanes.splice(lane, 1);
        else lanes[lane] = parent;
        if (second !== undefined) {
            rows.push(
                bars().slice(0, lane).join('') +
                    '|\\ ' +
                    lanes
                        .slice(lane + 1)
                        .map(() => '\\ ')
                        .join(''),
            );
            lanes.splice(lane + 1, 0, second);
        }
        rows.push(...rest.map(line => bars().join('') + line));
        // Lines that lead to one commit come together as soon as they can.
        for (let other = lanes.length - 1; other > 0; other--) {
            const meeting = lanes.indexOf(lanes[other]);
            if (meeting === other) continue;
            for (let place = other; place > meeting; place--) {
                const crossed = lanes.map((_, index) => (index === other ? '' : index === place - 1 ? '|/' : '| '));
                rows.push(crossed.join(''));
            }
            lanes.splice(other, 1);
        }
    }
    return rows.map(row => `${row.trimEnd()}\n`).join('');
}

/** `main..feature` is what the second name has and the first has not. */
function readRange(repository: Repository, names: readonly string[]): Commit[] {
    const starts: string[] = [];
    const hidden: string[] = [];
    for (const name of names) {
        const [, from, to] = /^(.*?)\.\.(.*)$/.exec(name) ?? [];
        if (from !== undefined) {
            hidden.push(demandCommit(repository, from || 'HEAD').id);
            starts.push(demandCommit(repository, to || 'HEAD').id);
        } else if (name.startsWith('^')) hidden.push(demandCommit(repository, name.slice(1)).id);
        else starts.push(demandCommit(repository, name).id);
    }
    const known = new Set(historyOf(repository, ...hidden).map(commit => commit.id));
    return historyOf(repository, ...starts).filter(commit => !known.has(commit.id));
}

function log(call: GitCall): string {
    const {repository, flags, options, values} = call;
    if (!headId(repository) && !values.length) {
        const name = 'branch' in repository.head ? repository.head.branch : 'HEAD';
        gitFail(`fatal: your current branch '${name}' does not have any commits yet`);
    }
    // A name that is not a commit is a path, as in Git itself.
    const isName = (value: string) =>
        value.includes('..') || matchPaths(call, value, allPaths(repository)).length === 0;
    const names = values.filter(isName);
    const specs = [...call.paths, ...values.filter(value => !isName(value))];
    const everything = [repository.branches.values(), repository.tracking.values()].flatMap(ids => [...ids]);
    const author = options.get('--author');
    const wanted = options.get('--grep');
    const added = options.get('-S');
    let commits = flags.has('--all')
        ? historyOf(repository, ...everything, ...(headId(repository) ? [headId(repository)!] : []))
        : readRange(repository, names.length ? names : ['HEAD']);
    commits = commits.filter(commit => {
        const before = parentTree(repository, commit);
        const paths = changedPaths(before, commit.tree);
        const count = (text = '') => text.split(added!).length;
        return (
            (!author || commit.author.includes(author)) &&
            (!wanted || commit.message.includes(wanted)) &&
            (!flags.has('--no-merges') || commit.parents.length < 2) &&
            (!flags.has('--merges') || commit.parents.length > 1) &&
            (added === undefined || paths.some(path => count(before.get(path)) !== count(commit.tree.get(path)))) &&
            (!specs.length || specs.some(spec => matchPaths(call, spec, paths).length > 0))
        );
    });
    const limit = options.get('-n');
    if (limit !== undefined) commits = commits.slice(0, Number(limit) || 0);
    if (flags.has('--reverse')) commits.reverse();
    const show = (commit: Commit): string[] => {
        const before = parentTree(repository, commit);
        const paths = changedPaths(before, commit.tree).filter(
            path => !specs.length || specs.some(spec => matchPaths(call, spec, [path]).length > 0),
        );
        const details = flags.has('-p')
            ? showDiff(keepPaths(before, paths), keepPaths(commit.tree, paths))
            : flags.has('--stat') && commit.parents.length < 2
              ? showStat(before, commit.tree, false)
              : '';
        const body = splitLines(details);
        if (flags.has('--oneline')) return [showOneLine(repository, commit), ...body];
        return [...showCommit(repository, commit), '', ...(body.length ? [...body, ''] : [])];
    };
    if (flags.has('--graph')) return drawGraph(commits, show);
    const rows = commits.flatMap(show);
    if (rows.at(-1) === '') rows.pop();
    return rows.map(row => `${row}\n`).join('');
}

const allPaths = (repository: Repository) =>
    new Set([...repository.commits.values()].flatMap(item => [...item.tree.keys()]));

function diff(call: GitCall): string {
    const {repository, flags, values} = call;
    const {files, head} = readChanges(call);
    const tracked = new Map(
        [...files].filter(([path]) => repository.index.has(path) || repository.conflicts.has(path)),
    );
    const known = [...allPaths(repository), ...repository.index.keys(), ...files.keys()];
    const isPath = (value: string) => !value.includes('..') && matchPaths(call, value, known).length > 0;
    const names = values.filter(value => !isPath(value));
    const specs = [...call.paths, ...values.filter(isPath)];
    const [range] = names;
    const [, from, dots, to] = /^(.*?)(\.{2,3})(.*)$/.exec(range ?? '') ?? [];
    const treeOf = (name: string) => demandCommit(repository, name || 'HEAD').tree;
    let [before, after]: Tree[] = flags.has('--staged')
        ? [range ? treeOf(range) : head, repository.index]
        : [repository.index, tracked];
    if (dots) {
        const [one, other] = [demandCommit(repository, from || 'HEAD'), demandCommit(repository, to || 'HEAD')];
        before = dots === '...' ? (findBase(repository, one.id, other.id)?.tree ?? new Map()) : one.tree;
        after = other.tree;
    } else if (range && !flags.has('--staged'))
        [before, after] = [treeOf(range), names[1] ? treeOf(names[1]) : tracked];
    const paths = changedPaths(before, after).filter(
        path => !specs.length || specs.some(spec => matchPaths(call, spec, [path]).length > 0),
    );
    if (flags.has('--name-only')) return paths.map(path => `${path}\n`).join('');
    const parts = [before, after].map(tree => keepPaths(tree, paths));
    return flags.has('--stat') ? showStat(parts[0], parts[1], false) : showDiff(parts[0], parts[1]);
}

function show(call: GitCall): string {
    const {repository, flags, values} = call;
    const [name = 'HEAD'] = values;
    const file = /^([^:]+):(.+)$/.exec(name);
    if (file) {
        const text = demandCommit(repository, file[1]).tree.get(file[2]);
        return text ?? gitFail(`fatal: path '${file[2]}' does not exist in '${file[1]}'`);
    }
    const commit = demandCommit(repository, name);
    const note = repository.tags.get(name)?.message;
    const before = parentTree(repository, commit);
    const body =
        commit.parents.length > 1
            ? ''
            : flags.has('--stat')
              ? showStat(before, commit.tree, false)
              : showDiff(before, commit.tree);
    const head = flags.has('--oneline')
        ? showOneLine(repository, commit)
        : showCommit(repository, commit).join('\n') + '\n';
    return `${note ? `tag ${name}\n\n${note}\n\n` : ''}${head}${body && !flags.has('--oneline') ? '\n' : ''}${body}`;
}

/** Who wrote every line that a file has now. */
function blame(call: GitCall): string {
    const {repository} = call;
    const spec = [...call.values, ...call.paths].at(-1) ?? gitFail('usage: git blame <file>', 129);
    const start = demandCommit(repository, 'HEAD');
    const [path] = matchPaths(call, spec, start.tree.keys());
    if (!path) gitFail(`fatal: no such path '${spec}' in HEAD`);
    const text = splitLines(start.tree.get(path)!);
    const authors = new Array<Commit>(text.length).fill(start);
    /** Lines whose author is still looked for: their places in the text of `commit`. */
    const follow = (commit: Commit, places: Map<number, number>) => {
        const now = splitLines(commit.tree.get(path) ?? '');
        for (const place of places.keys()) authors[place] = commit;
        for (const parent of commit.parents.map(id => repository.commits.get(id)!)) {
            const matches = matchLines(now, splitLines(parent.tree.get(path) ?? ''));
            const older = new Map(
                [...places].map(([place, line]) => [place, matches[line]] as const).filter(item => item[1] >= 0),
            );
            for (const place of older.keys()) places.delete(place);
            if (older.size) follow(parent, older);
        }
    };
    follow(start, new Map(text.map((_, index) => [index, index])));
    const names = authors.map(commit => commit.author.replace(/ <.*/, ''));
    const width = Math.max(...names.map(name => name.length));
    return text
        .map((line, index) => {
            const date = timeOf(authors[index]).toISOString().slice(0, 10);
            return `${shortId(authors[index].id)} (${names[index].padEnd(width)} ${date} ${index + 1}) ${line}\n`;
        })
        .join('');
}

export const showCommands: GitCommands = {
    status: {
        usage: 'git status [-s]',
        flags: ['-s|--short'],
        run: call => (call.flags.has('-s') ? showShortStatus(call) : showStatus(call)),
    },
    log: {
        usage: 'git log [--oneline] [--graph] [--all] [-n 5] [-p] [--stat] [name] [-- path]',
        flags: [
            '--oneline',
            '--graph',
            '--all',
            '-p|--patch',
            '--stat',
            '--decorate',
            '--follow',
            '--no-merges',
            '--merges',
            '--reverse',
        ],
        options: ['-n|--max-count', '--author', '--grep', '-S'],
        run: log,
    },
    diff: {
        usage: 'git diff [--staged] [--stat] [name] [name] [-- path]',
        flags: ['--staged|--cached', '--stat', '--name-only'],
        run: diff,
    },
    show: {usage: 'git show [--stat] [name]', flags: ['--stat', '--oneline'], run: show},
    blame: {usage: 'git blame <file>', run: blame},
    reflog: {
        usage: 'git reflog',
        options: ['-n'],
        run: ({repository, options}) =>
            repository.log
                .slice(0, Number(options.get('-n') ?? repository.log.length))
                .map(({commit, note}, index) => `${shortId(commit)} HEAD@{${index}}: ${note}\n`)
                .join(''),
    },
    'ls-files': {
        usage: 'git ls-files',
        run: ({repository}) =>
            [...repository.index.keys()]
                .sort()
                .map(path => `${path}\n`)
                .join(''),
    },
    'rev-parse': {
        usage: 'git rev-parse [--short] <name>',
        flags: ['--short', '--abbrev-ref', '--show-toplevel'],
        run: ({repository, flags, values}) => {
            if (flags.has('--show-toplevel')) return `${repository.root}\n`;
            if (flags.has('--abbrev-ref')) return `${'branch' in repository.head ? repository.head.branch : 'HEAD'}\n`;
            const {id} = demandCommit(repository, values[0] ?? 'HEAD');
            return `${flags.has('--short') ? shortId(id) : id}\n`;
        },
    },
};
