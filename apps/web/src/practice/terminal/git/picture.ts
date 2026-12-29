import type {ShellState} from '../computer.ts';
import type {Commit, Repository} from './model.ts';
import {headId, historyOf, shortId, titleOf} from './repository.ts';
import {readChanges, sortForGraph} from './show.ts';

export interface CommitLabel {
    kind: 'head' | 'branch' | 'remote' | 'tag';
    name: string;
}

export interface CommitRow {
    id: string;
    title: string;
    lane: number;
    labels: CommitLabel[];
    /** No branch leads here any more; only the reflog remembers it. */
    lost: boolean;
    /** Rows and lanes of the parents. */
    parents: {row: number; lane: number}[];
}

/** The history as rows, the newest on top: every line of development has its own lane. */
export function drawCommits(repository: Repository): {rows: CommitRow[]; lanes: number} {
    const {branches, tracking, tags, head} = repository;
    const current = headId(repository);
    const stashed = new Set(repository.stash.map(({commit}) => commit));
    const names = [...branches.values(), ...tracking.values(), ...[...tags.values()].map(({commit}) => commit)];
    const reachable = historyOf(repository, ...names, ...(current ? [current] : []));
    const known = new Set(reachable.map(({id}) => id));
    const lost = historyOf(repository, ...repository.log.map(({commit}) => commit)).filter(
        ({id}) => !known.has(id) && !stashed.has(id),
    );
    const commits = sortForGraph([...reachable, ...lost].sort((a, b) => b.time - a.time));
    const rowOf = new Map(commits.map(({id}, row) => [id, row]));

    // The first branch keeps the left lane, so the picture does not jump when another one becomes current.
    const lanes = new Map<string, number>();
    /** The row where the line of a lane ends; the lane is free below it. */
    const ends: number[] = [];
    const main = branches.get('main') ?? branches.get('master') ?? tracking.get('origin/main') ?? current;
    const follow = (start: string, lane: number) => {
        for (let commit = repository.commits.get(start); commit && !lanes.has(commit.id);) {
            lanes.set(commit.id, lane);
            const next: string | undefined = commit.parents[0];
            ends[lane] = rowOf.get(next ?? commit.id)!;
            commit = next ? repository.commits.get(next) : undefined;
        }
    };
    if (main) follow(main, 0);
    for (const commit of commits) {
        if (lanes.has(commit.id)) continue;
        const row = rowOf.get(commit.id)!;
        let lane = 1;
        while (ends[lane] !== undefined && ends[lane] > row) lane++;
        follow(commit.id, lane);
    }

    // Nobody works on the server, so its HEAD says nothing to the learner.
    const isHere = repository.root !== '';
    const labelsOf = ({id}: Commit): CommitLabel[] => [
        ...(isHere && id === current ? [{kind: 'head' as const, name: 'branch' in head ? head.branch : 'HEAD'}] : []),
        ...[...branches]
            .filter(([name, commit]) => commit === id && !(isHere && 'branch' in head && head.branch === name))
            .map(([name]) => ({kind: 'branch' as const, name})),
        ...[...tracking].filter(item => item[1] === id).map(([name]) => ({kind: 'remote' as const, name})),
        ...[...tags].filter(item => item[1].commit === id).map(([name]) => ({kind: 'tag' as const, name})),
    ];
    return {
        rows: commits.map(commit => ({
            id: shortId(commit.id),
            title: titleOf(commit),
            lane: lanes.get(commit.id)!,
            labels: labelsOf(commit),
            lost: !known.has(commit.id),
            parents: commit.parents.map(id => ({row: rowOf.get(id)!, lane: lanes.get(id)!})),
        })),
        lanes: Math.max(...lanes.values(), 0) + 1,
    };
}

export type FilePlace = 'new' | 'edited' | 'staged' | 'conflict';

/** Files that differ from the last commit and the place where their changes are now. */
export function listPlaces(state: ShellState, repository: Repository): {place: FilePlace; paths: string[]}[] {
    const {staged, edited, untracked} = readChanges({state, repository});
    const places: {place: FilePlace; paths: string[]}[] = [
        {place: 'new', paths: untracked},
        {place: 'edited', paths: edited},
        {place: 'conflict', paths: [...repository.conflicts.keys()]},
        {place: 'staged', paths: staged},
    ];
    return places.filter(({paths}) => paths.length > 0);
}
