import {matchPaths, type GitCall} from './call.ts';
import type {Commit, Tree} from './model.ts';
import {gitFail, headTree, setIndex, writeWorkFile} from './repository.ts';

const noMatch = (spec: string): never => gitFail(`error: pathspec '${spec}' did not match any file(s) known to git`, 1);

/** Takes files from the index or a commit back into the folder, or from a commit into the index. */
export function restoreFiles(
    call: GitCall,
    specs: readonly string[],
    source: Commit | undefined,
    into: 'index' | 'folder' | 'both',
) {
    const {state, repository} = call;
    const from: Tree = source?.tree ?? (into === 'folder' ? repository.index : headTree(repository));
    if (!specs.length) gitFail('fatal: you must specify path(s) to restore');
    let count = 0;
    for (const spec of specs) {
        const found = matchPaths(call, spec, new Set([...from.keys(), ...repository.index.keys()]));
        if (!found.length) noMatch(spec);
        for (const path of found) {
            if (into !== 'folder') setIndex(repository, path, from.get(path));
            if (into !== 'index') writeWorkFile(state, repository, path, from.get(path));
            count++;
        }
    }
    return count;
}
