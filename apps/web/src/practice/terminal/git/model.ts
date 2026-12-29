/** What a repository of the pretend terminal is made of. */

/** Paths from the root of the repository and their texts. */
export type Tree = ReadonlyMap<string, string>;

export interface Commit {
    id: string;
    parents: string[];
    tree: Tree;
    message: string;
    author: string;
    /** Commits are numbered in the order they were made: a pretend clock. */
    time: number;
}

/** A merge, cherry-pick, revert or rebase that stopped at a conflict. */
export interface Unfinished {
    kind: 'merge' | 'cherry-pick' | 'revert' | 'rebase';
    /** The commit that is being applied. */
    commit: string;
    message: string;
    /** Where the branch was before. */
    start: string;
    /** Commits a rebase has not applied yet, and the branch it moves. */
    left?: string[];
    branch?: string;
    onto?: string;
}

export interface Repository {
    /** The folder with `.git`; a remote repository has none. */
    root: string;
    commits: Map<string, Commit>;
    branches: Map<string, string>;
    /** Branches of the remote as they were seen last: `origin/main`. */
    tracking: Map<string, string>;
    /** The remote branch that a local one follows. */
    upstreams: Map<string, string>;
    tags: Map<string, {commit: string; message?: string}>;
    /** Settings of this repository only; they win over the common ones. */
    settings: Map<string, string>;
    /** The search for the commit that broke something. */
    bisect?: {start: Repository['head']; bad?: string; good: string[]; skipped: string[]};
    remotes: Map<string, string>;
    /** The name of a branch or, when nothing is checked out by name, the id of a commit. */
    head: {branch: string} | {commit: string};
    index: Map<string, string>;
    /** Files where two changes met and nobody has decided yet: both versions. */
    conflicts: Map<string, {ours?: string; theirs?: string}>;
    unfinished?: Unfinished;
    /** `extra` are the files that Git did not know. */
    stash: {commit: string; message: string; extra: string[]}[];
    /** Where HEAD has been, the newest first. */
    log: {commit: string; note: string}[];
}

export interface RemoteRepository extends Repository {
    /** Branches that change only through a pull request. */
    closed: readonly string[];
}

export interface GitState {
    settings: Map<string, string>;
    clock: number;
    /** By the folder on this computer. */
    repositories: Map<string, Repository>;
    /** By the address. */
    remotes: Map<string, RemoteRepository>;
}

export const createGitState = (): GitState => ({
    settings: new Map(),
    clock: 0,
    repositories: new Map(),
    remotes: new Map(),
});

export function createRepository(root: string, branch = 'main'): Repository {
    return {
        root,
        commits: new Map(),
        branches: new Map(),
        tracking: new Map(),
        upstreams: new Map(),
        tags: new Map(),
        settings: new Map(),
        remotes: new Map(),
        head: {branch},
        index: new Map(),
        conflicts: new Map(),
        stash: [],
        log: [],
    };
}
