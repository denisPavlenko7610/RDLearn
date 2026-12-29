/** Git of the pretend terminal: it works with the files of the pretend computer only. See Docs/ADR-021. */
import type {Call, Command} from '../command.ts';
import {ShellError, isFolder, resolvePath} from '../computer.ts';
import {readArguments, type GitCall, type GitCommands} from './call.ts';
import {bisectCommands} from './bisect.ts';
import {branchCommands} from './branches.ts';
import {changeCommands} from './changes.ts';
import {historyCommands} from './history.ts';
import {remoteCommands} from './remote.ts';
import {findRepository, gitFail, readSetting} from './repository.ts';
import {showCommands} from './show.ts';

const commands: GitCommands = {
    ...changeCommands,
    ...showCommands,
    ...branchCommands,
    ...historyCommands,
    ...bisectCommands,
    ...remoteCommands,
};
const names = Object.keys(commands);

function countEdits(from: string, to: string): number {
    let row = Array.from({length: to.length + 1}, (_, index) => index);
    for (let i = 1; i <= from.length; i++) {
        const next = [i];
        for (let j = 1; j <= to.length; j++)
            next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (from[i - 1] === to[j - 1] ? 0 : 1)));
        row = next;
    }
    return row[to.length];
}

function rejectUnknown(name: string): never {
    const [near] = names
        .map(item => ({item, edits: countEdits(name, item)}))
        .filter(({edits}) => edits < 3)
        .sort((a, b) => a.edits - b.edits);
    gitFail(
        `git: '${name}' is not a git command. See 'git --help'.` +
            (near ? `\n\nThe most similar command is\n\t${near.item}` : ''),
        1,
    );
}

/** Runs one script with the shell around Git and tells what it printed. */
export type RunScript = (call: Call, path: string, args: string[]) => string;

function runGit(call: Call, words: readonly string[], runScript: RunScript): string {
    const {state} = call;
    const [name, ...rest] = words;
    if (name === undefined || name === 'help' || name === '--help') {
        return `usage: git <command>\n\n${names.map(item => `   ${commands[item].usage}\n`).join('')}`;
    }
    if (name === '--version' || name === 'version') return 'git version 2.55.0\n';
    const command = Object.hasOwn(commands, name) ? commands[name] : rejectUnknown(name);
    if (rest.includes('--help') || rest.includes('-h')) return `usage: ${command.usage}\n`;
    const repository = findRepository(state);
    if (!repository && !command.anywhere)
        gitFail('fatal: not a git repository (or any of the parent directories): .git');
    const gitCall: GitCall = {
        ...readArguments(command, rest),
        state,
        // Commands that work anywhere check it themselves.
        repository: repository!,
        runGit: next => runGit(call, next, runScript),
        runHook: (hook, args = []) => {
            const folder = readSetting(state, repository, 'core.hooksPath');
            const path = `${folder ? resolvePath({...state, cwd: repository!.root}, folder) : `${repository!.root}/.git/hooks`}/${hook}`;
            const mode = state.access.get(path)?.mode ?? 0;
            if (!state.files.has(path) || isFolder(state, path)) return {output: '', passed: true};
            if (!(mode & 0o100)) {
                return {
                    output: `hint: The '${hook}' hook was ignored because it's not set as executable.\n`,
                    passed: true,
                };
            }
            const {cwd, code} = state;
            state.cwd = repository!.root;
            const output = runScript({...call, name: 'bash'}, path, args);
            const passed = state.code === 0;
            state.cwd = cwd;
            state.code = code;
            return {output, passed};
        },
    };
    return command.run(gitCall);
}

export const createGitCommand = (runScript: RunScript): Command => ({
    names: ['git'],
    usage: 'git <command>',
    raw: true,
    run: call => {
        const output = runGit(call, call.values, runScript);
        if (output.length > 100_000) throw new ShellError('unsupported', 'git: too much output');
        return output;
    },
});
