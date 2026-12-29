/** The search for the commit that broke something. */
import {type GitCall, type GitCommands} from './call.ts';
import {demandClean, moveTo} from './branches.ts';
import type {Tree} from './model.ts';
import {demandCommit, gitFail, historyOf, shortId, titleOf} from './repository.ts';
import {showCommit, showStat} from './show.ts';

/** Halves the history until one commit is left. */
function bisect(call: GitCall): string {
    const {state, repository} = call;
    const [action, ...names] = call.values;
    if (action === 'start') {
        demandClean(call, 'bisect');
        repository.bisect = {start: repository.head, good: [], skipped: []};
        if (names[0]) repository.bisect.bad = demandCommit(repository, names[0]).id;
        repository.bisect.good = names.slice(1).map(name => demandCommit(repository, name).id);
    }
    const search = repository.bisect ?? gitFail('You need to start by "git bisect start"', 1);
    if (action === 'reset') {
        const target = 'branch' in search.start ? search.start.branch : search.start.commit;
        repository.bisect = undefined;
        const output = moveTo(state, repository, search.start, demandCommit(repository, target));
        return `${output}Switched to ${'branch' in search.start ? `branch '${target}'` : shortId(target)}\n`;
    }
    if (action === 'bad') search.bad = demandCommit(repository, names[0] ?? 'HEAD').id;
    else if (action === 'good') search.good.push(demandCommit(repository, names[0] ?? 'HEAD').id);
    else if (action === 'skip') search.skipped.push(demandCommit(repository, names[0] ?? 'HEAD').id);
    else if (action !== 'start') gitFail('usage: git bisect start|bad|good|skip|reset', 129);
    if (!search.bad || !search.good.length) {
        const missing = search.bad
            ? 'good commit(s), bad commit known'
            : search.good.length
              ? 'bad commit, 1 good commit known'
              : 'both good and bad commits';
        return `status: waiting for ${missing}\n`;
    }
    const known = new Set(historyOf(repository, ...search.good).map(({id}) => id));
    const suspects = historyOf(repository, search.bad).filter(({id}) => !known.has(id));
    if (suspects.length === 1) {
        const [found] = suspects;
        const before: Tree = found.parents.length ? repository.commits.get(found.parents[0])!.tree : new Map();
        return `${found.id} is the first bad commit\n${showCommit(repository, found).join('\n')}\n\n${showStat(before, found.tree)}`;
    }
    if (!suspects.length) gitFail('error: the bad commit is an ancestor of the good one', 1);
    // The commit with half of the suspects behind it, or the nearest one that was not skipped.
    const half = Math.floor(suspects.length / 2);
    const middle =
        suspects
            .slice(1)
            .filter(({id}) => !search.skipped.includes(id))
            .sort((a, b) => Math.abs(suspects.indexOf(a) - half) - Math.abs(suspects.indexOf(b) - half))[0] ??
        gitFail('There are only commits left that were skipped: the first bad commit cannot be named exactly.', 2);
    const output = moveTo(state, repository, {commit: middle.id}, middle);
    const left = Math.floor(suspects.length / 2) - 1;
    const whole = Math.floor(Math.log2(suspects.length));
    const rest = suspects.length - 2 ** whole;
    const steps = 2 ** whole < 3 * rest ? whole : whole - 1;
    return `${output}Bisecting: ${left} revision${left === 1 ? '' : 's'} left to test after this (roughly ${steps} step${steps === 1 ? '' : 's'})\n[${middle.id}] ${titleOf(middle)}\n`;
}

export const bisectCommands: GitCommands = {
    bisect: {usage: 'git bisect start|bad|good|skip|reset', run: bisect},
};
