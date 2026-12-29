import type {ShellState} from '../computer.ts';
import type {Repository} from './model.ts';
import {historyOf, titleOf} from './repository.ts';
import {readChanges} from './show.ts';

export interface RepositoryGoal {
    /** The branch the learner is on. */
    head?: string;
    /** Nothing waits for a commit, no merge is unfinished. */
    clean?: true;
    /** Exactly these files are ready for the next commit. */
    staged?: string[];
    /** How many times work is put aside. */
    stash?: number;
    /** Tags and the first lines of the commits they stand on. */
    tags?: Record<string, string>;
    /** `null` means that the branch must be gone. */
    branches?: Record<string, BranchGoal | null>;
}

export interface BranchGoal {
    /** Commits in the whole history of the branch. */
    commits?: number;
    /** Merge commits among them. */
    merges?: number;
    /** First lines of commits that must be in the history, the oldest first, and those that must not. */
    has?: string[];
    lacks?: string[];
    /** Texts of the files in the last commit; `null` means that the file must not be there. */
    files?: Record<string, string | null>;
}

const isSubsequence = (wanted: readonly string[], actual: readonly string[]) => {
    let found = 0;
    for (const item of actual) if (item === wanted[found]) found++;
    return found === wanted.length;
};

const trimEnd = (text: string) => text.replace(/\n+$/, '');

function isBranchRight(repository: Repository, name: string, goal: BranchGoal | null): boolean {
    const id = repository.branches.get(name);
    if (!id || !goal) return !id && !goal;
    const history = historyOf(repository, id).reverse();
    const titles = history.map(titleOf);
    const {tree} = repository.commits.get(id)!;
    return (
        (goal.commits === undefined || history.length === goal.commits) &&
        (goal.merges === undefined || history.filter(({parents}) => parents.length > 1).length === goal.merges) &&
        isSubsequence(goal.has ?? [], titles) &&
        !(goal.lacks ?? []).some(title => titles.includes(title)) &&
        Object.entries(goal.files ?? {}).every(([path, text]) => {
            const actual = tree.get(path);
            return text === null ? actual === undefined : actual !== undefined && trimEnd(actual) === trimEnd(text);
        })
    );
}

function isClean(state: ShellState, repository: Repository): boolean {
    const {staged, edited, untracked} = readChanges({state, repository});
    return ![...staged, ...edited, ...untracked, ...repository.conflicts.keys()].length && !repository.unfinished;
}

/** Looks at the result, not at the commands: the same history may be made in many ways. */
export function isRepositoryRight(state: ShellState, place: string, goal: RepositoryGoal): boolean {
    const {repositories, remotes} = state.git;
    const isHere = state.files.has(`${place}/.git`);
    const repository = remotes.get(place) ?? (isHere ? repositories.get(place) : undefined);
    if (!repository) return false;
    return (
        (goal.head === undefined || ('branch' in repository.head && repository.head.branch === goal.head)) &&
        (!goal.clean || isClean(state, repository)) &&
        (goal.staged === undefined ||
            JSON.stringify([...goal.staged].sort()) === JSON.stringify(readChanges({state, repository}).staged)) &&
        (goal.stash === undefined || repository.stash.length === goal.stash) &&
        Object.entries(goal.tags ?? {}).every(([name, title]) => {
            const commit = repository.commits.get(repository.tags.get(name)?.commit ?? '');
            return commit !== undefined && titleOf(commit) === title;
        }) &&
        Object.entries(goal.branches ?? {}).every(([name, branch]) => isBranchRight(repository, name, branch))
    );
}
