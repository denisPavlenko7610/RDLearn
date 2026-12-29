/**
 * A pretend shell: it reads a typed line and changes a pretend computer. Nothing here runs on the learner's device.
 * Commands exist under their bash and PowerShell names, and the state after them is the same. See Docs/ADR-021.
 */
import {existing, fail, joinLines, need, readFile, type Call, type Command} from './command.ts';
import {
    ShellError,
    baseName,
    childrenOf,
    createShell,
    isFolder,
    isInside,
    maxFileLength,
    mayReach,
    mayUse,
    resolvePath,
    runRight,
    userName,
    writeFile,
    type ShellProblem,
    type ShellState,
    type TerminalSetup,
} from './computer.ts';
import {maxEditorLength, readEdit} from './editor.ts';
import {fileCommands, wildcard} from './file-commands.ts';
import {createDockerCommand} from './docker/docker.ts';
import {createGitCommand} from './git/git.ts';
import {networkCommands} from './network-commands.ts';
import {systemCommands} from './system-commands.ts';

export type {ShellProblem, ShellState, TerminalSetup} from './computer.ts';

export interface ShellStep {
    command: string;
    /** The folder the command was typed in. */
    cwd: string;
    stdout: string;
    stderr: string;
    problem?: ShellProblem;
    /** The exit code: 0 means success. */
    code: number;
    /** The line prints text the learner typed, so its output proves nothing. */
    echoed: boolean;
}

export const maxTerminalCommands = 200;
export const maxCommandLength = 500;
/** One typed line may start a script; this many commands are enough for an honest one. */
const maxCommandsPerLine = 1000;
const maxScriptDepth = 20;

interface Word {
    text: string;
    /** Positions of `*` and `?` that were not quoted. */
    wild: ReadonlySet<number>;
    quoted: boolean;
    /** Where the value starts in `NAME=value`. */
    assigns?: number;
}

type Token = {word: Word} | {operator: string; start: number; end: number};
/** Finds the value of `$name`; absent while only the structure of a line is read. */
type Lookup = (name: string) => string;

const links = ['&&', '||', ';'];
const operators = [...links, '>>', '|', '>'];
const errorOperators = ['2>&1', '2>>', '2>'];
const variable = /^\$(?:env:(\w+)|\{(?:env:)?(\w+)\}|(args\[\d\])|([A-Za-z_]\w*|[?#@0-9]))/i;

function tokenize(line: string, lookup: Lookup = () => ''): Token[] {
    const tokens: Token[] = [];
    let text = '';
    let wild = new Set<number>();
    let quoted = false;
    let open = false;
    let assigns: number | undefined;
    const flush = () => {
        if (open) tokens.push({word: {text, wild, quoted, assigns}});
        text = '';
        wild = new Set();
        quoted = false;
        open = false;
        assigns = undefined;
    };
    /** Puts the value of a variable in place; returns how many characters its name took. */
    const substitute = (index: number): number => {
        const rest = line.slice(index);
        if (/^\$[({]/.test(rest) && !variable.test(rest)) {
            throw new ShellError('unsupported', `"${rest.slice(0, 2)}" is not supported in this terminal`);
        }
        const match = variable.exec(rest);
        if (!match) {
            text += '$';
            open = true;
            return 1;
        }
        const value = lookup(match[1] ?? match[2] ?? match[3] ?? match[4]);
        text += value;
        // An empty variable outside quotes leaves no word at all.
        if (value) open = true;
        return match[0].length;
    };
    for (let index = 0; index < line.length; index++) {
        const char = line[index];
        if (char === "'") {
            const end = line.indexOf(char, index + 1);
            if (end < 0) throw new ShellError('usage', `syntax error: missing closing ${char}`);
            text += line.slice(index + 1, end);
            open = quoted = true;
            index = end;
        } else if (char === '"') {
            open = quoted = true;
            for (index++; line[index] !== '"'; index++) {
                if (index >= line.length) throw new ShellError('usage', `syntax error: missing closing ${char}`);
                if (line[index] === '\\' && /["$\\]/.test(line[index + 1] ?? '')) text += line[++index];
                else if (line[index] === '$') index += substitute(index) - 1;
                else text += line[index];
            }
        } else if (char === '\\' && /[\s"'*?$]/.test(line[index + 1] ?? '')) {
            text += line[++index];
            open = true;
        } else if (/\s/.test(char)) {
            flush();
        } else if (char === '$') {
            index += substitute(index) - 1;
        } else {
            const operator =
                (open ? undefined : errorOperators.find(item => line.startsWith(item, index))) ??
                operators.find(item => line.startsWith(item, index));
            if (operator) {
                flush();
                tokens.push({operator, start: index, end: index + operator.length});
                index += operator.length - 1;
            } else if ('<&`()'.includes(char)) {
                throw new ShellError('unsupported', `"${char}" is not supported in this terminal`);
            } else {
                if (char === '*' || char === '?') wild.add(text.length);
                if (char === '=' && !quoted && assigns === undefined && /^[A-Za-z_]\w*$/.test(text))
                    assigns = text.length + 1;
                // PowerShell accepts both separators.
                text += char === '\\' ? '/' : char;
                open = true;
            }
        }
    }
    flush();
    return tokens;
}

function lookupIn(state: ShellState): Lookup {
    return name => {
        const lower = name.toLowerCase();
        if (name === '?' || lower === 'lastexitcode') return String(state.code);
        if (lower === 'null') return '/dev/null';
        if (lower === 'pwd') return state.cwd;
        const args = state.script?.args ?? [];
        if (name === '#') return String(args.length);
        if (name === '@') return args.join(' ');
        if (name === '0') return state.script?.path ?? 'bash';
        if (/^\d$/.test(name)) return args[Number(name) - 1] ?? '';
        const position = /^args\[(\d)\]$/.exec(lower);
        if (position) return args[Number(position[1])] ?? '';
        return state.env.get(knownName(state, name))?.value ?? '';
    };
}

/** PowerShell does not tell `$env:Path` from `$env:PATH`. */
function knownName(state: ShellState, name: string): string {
    if (state.env.has(name)) return name;
    return (
        [...state.env.keys()].find(item => item.toLowerCase() === name.toLowerCase() && item === item.toUpperCase()) ??
        name
    );
}

/** Replaces `*.txt` with the names it matches; like bash, leaves the word alone when nothing matches. */
function expand(state: ShellState, word: Word): string[] {
    if (word.wild.size === 0) return [word.text];
    const start = word.text.lastIndexOf('/') + 1;
    if ([...word.wild].some(index => index < start)) {
        // `?` of a web address is not a pattern.
        if (/^https?:/i.test(word.text)) return [word.text];
        throw new ShellError('unsupported', 'a pattern is supported only in the last part of a path');
    }
    const prefix = word.text.slice(0, start);
    const name = word.text.slice(start);
    const pattern = wildcard(name, index => word.wild.has(index + start));
    const found = childrenOf(state, resolvePath(state, prefix || '.'))
        .map(baseName)
        .filter(item => pattern.test(item) && (name.startsWith('.') || !item.startsWith('.')));
    return found.length ? found.map(item => prefix + item) : [word.text];
}

/** Leaves the running script. */
class ScriptExit extends Error {}

/** Runs the lines of a file. A script gets a copy of the exported variables; `source` works in the shell itself. */
function runScript(call: Call, path: string, args: string[], inPlace = false): string {
    const {state} = call;
    const text = readFile(call, path);
    const depth = (state.script?.depth ?? 0) + 1;
    if (depth > maxScriptDepth) fail(call, 'unsupported', `${path}: the script calls itself too many times`);
    const {cwd, env, script} = state;
    state.script = {path: resolvePath(state, path), args, strict: false, depth};
    if (!inPlace) state.env = new Map([...env].filter(([, {exported}]) => exported));
    state.code = 0;
    let output = '';
    try {
        for (const line of text.split('\n').map(item => item.trim())) {
            if (!line || line.startsWith('#')) continue;
            output += execute(state, line);
            if (output.length > maxFileLength) fail(call, 'unsupported', `${path}: too much output`);
            if (state.script.strict && state.code !== 0) break;
        }
    } catch (error) {
        if (!(error instanceof ScriptExit)) throw error;
        output += error.message;
    } finally {
        state.script = script;
        if (!inPlace) {
            state.cwd = cwd;
            state.env = env;
        }
    }
    return output;
}

/** The file that a bare name starts: the folders of PATH are searched in order. */
function findProgram(state: ShellState, name: string): string | undefined {
    return (state.env.get('PATH')?.value ?? '')
        .split(':')
        .filter(folder => folder.startsWith('/'))
        .map(folder => resolvePath(state, `${folder}/${name}`))
        .find(
            path => typeof state.files.get(path) === 'string' && mayReach(state, path) && mayUse(state, path, runRight),
        );
}

const shellCommands: Command[] = [
    {
        names: ['bash', 'sh', 'pwsh', 'powershell'],
        usage: 'bash <script> [values]',
        raw: true,
        run: call => {
            if (call.values[0] === '-c') return execute(call.state, call.values[1] ?? '');
            const [path, ...args] = call.values.filter(value => value.toLowerCase() !== '-file');
            if (path === undefined) fail(call, 'usage', 'missing script name');
            return runScript(call, path, args);
        },
    },
    {
        names: ['source', '.'],
        usage: 'source <script>',
        raw: true,
        run: call => {
            need(call, 1);
            return runScript(call, call.values[0], call.values.slice(1), true);
        },
    },
    {
        names: ['set'],
        usage: 'set -e',
        raw: true,
        run: call => {
            if (call.values.join(' ') !== '-e' || !call.state.script) {
                fail(call, 'unsupported', 'only "set -e" inside a script is supported in this terminal');
            }
            call.state.script.strict = true;
            return '';
        },
    },
    {
        names: ['exit'],
        usage: 'exit [code]',
        run: call => {
            const code = call.values[0] ?? String(call.lastCode);
            if (!/^\d{1,3}$/.test(code)) fail(call, 'usage', `${code}: numeric argument required`);
            if (!call.state.script)
                fail(call, 'unsupported', 'the terminal stays open here; exit works inside a script');
            call.state.code = Number(code);
            throw new ScriptExit('');
        },
    },
    {
        names: ['which', 'get-command'],
        usage: 'which <name>',
        run: call => {
            need(call, 1);
            const name = call.values[0];
            if (findCommand(name)) return `/usr/bin/${name}\n`;
            const path = findProgram(call.state, name);
            if (path) return `${path}\n`;
            fail(call, 'unknown-command', `no ${name} in (${call.state.env.get('PATH')?.value ?? ''})`);
        },
    },
    {
        names: ['nano', 'vim', 'vi', 'notepad', 'code'],
        usage: 'nano <file>',
        raw: true,
        run: call => fail(call, 'usage', 'the editor opens one file, and the command stands alone on the line'),
    },
    {
        names: ['history', 'get-history'],
        usage: 'history',
        run: ({state}) => joinLines(state.history.map((line, index) => `${String(index + 1).padStart(5)}  ${line}`)),
    },
    {names: ['clear', 'cls', 'clear-host'], usage: 'clear', run: () => ''},
    {
        names: ['help', 'get-help'],
        usage: 'help [command]',
        run: call => {
            const name = call.values[0];
            if (name === undefined) return joinLines([...commands.map(item => item.usage), 'sudo <command>'].sort());
            const command = findCommand(name);
            if (!command) fail(call, 'unknown-command', `no help for ${name}`);
            return `${command.usage}\n${command.names.join(', ')}\n`;
        },
    },
];

const commands = [
    ...fileCommands,
    ...systemCommands,
    ...networkCommands,
    ...shellCommands,
    createGitCommand(runScript),
    createDockerCommand(runLine),
];
const findCommand = (name: string, guest?: ShellState['guest']) =>
    [...(guest?.commands ?? []), ...commands].find(item => item.names.includes(name.toLowerCase()));
const keywords = ['if', 'then', 'else', 'fi', 'for', 'foreach', 'while', 'do', 'done', 'function', 'param', 'case'];

function runAsRoot(state: ShellState, words: readonly Word[], stdin: string | undefined): string {
    if (words.length < 2) throw new ShellError('usage', 'usage: sudo <command>');
    if (!state.setup.sudo && state.user !== 'root') {
        throw new ShellError('permission', `sudo: ${userName} is not in the sudoers file`);
    }
    const {user} = state;
    state.user = 'root';
    try {
        return runCommand(state, words.slice(1), stdin);
    } finally {
        state.user = user;
    }
}

function runCommand(state: ShellState, words: readonly Word[], stdin: string | undefined): string {
    if (state.budget-- <= 0) throw new ShellError('unsupported', 'too many commands for one line');
    const lastCode = state.code;
    state.code = 0;
    const settings = words.findIndex(word => word.assigns === undefined);
    if (settings !== 0) {
        const values = (settings < 0 ? words : words.slice(0, settings)).map(({text, assigns}) => ({
            name: text.slice(0, assigns! - 1),
            value: text.slice(assigns),
        }));
        const before = new Map(state.env);
        for (const {name, value} of values) {
            state.env.set(name, {value, exported: settings > 0 || (before.get(name)?.exported ?? false)});
        }
        if (settings < 0) return '';
        // `NAME=value command` sets the variable for this command only.
        try {
            return runCommand(state, words.slice(settings), stdin);
        } finally {
            state.env = before;
        }
    }
    const name = words[0].text;
    if (name.toLowerCase() === 'sudo') return runAsRoot(state, words, stdin);
    if (keywords.includes(name.toLowerCase())) {
        throw new ShellError('unsupported', `"${name}" is not supported in this terminal`);
    }
    if (state.guest && !name.includes('/') && !state.guest.has(name))
        throw new ShellError('unknown-command', `sh: ${name}: not found`, 127);
    const command = findCommand(name.replace(/^\/bin\//, ''), state.guest);
    const values: string[] = [];
    const flags = new Set<string>();
    const options = new Map<string, string[]>();
    const call: Call = {state, name, values, flags, options, stdin, lastCode};
    if (!command) {
        const args = words.slice(1).flatMap(word => expand(state, word));
        if (!name.includes('/')) {
            const program = findProgram(state, name);
            if (!program) throw new ShellError('unknown-command', `${name}: command not found`, 127);
            return runScript(call, program, args);
        }
        const shell = {...call, name: 'bash'};
        const path = existing(shell, name);
        if (isFolder(state, path)) fail(shell, 'folder', `${name}: Is a directory`, 126);
        if (!path.endsWith('.ps1') && !mayUse(state, path, runRight)) {
            fail(shell, 'permission', `${name}: Permission denied`, 126);
        }
        return runScript(shell, name, args);
    }
    const known = (list: string[] | undefined, text: string) =>
        [text, text.toLowerCase()].find(item => list?.includes(item));
    for (let index = 1; index < words.length; index++) {
        const word = words[index];
        const isMode = command.names[0] === 'chmod' && /^-[rwx]+$/.test(word.text);
        if (!word.quoted && word.text === '--help') return `usage: ${command.usage}\n`;
        if (command.raw) values.push(...(command.names[0] === 'echo' ? [word.text] : expand(state, word)));
        else if (!word.quoted && word.text.length > 1 && word.text.startsWith('-') && !isMode) {
            const flag = known(command.flags, word.text);
            const key = known(command.options, word.text);
            // `-rn` is `-r -n`.
            const letters = /^-[a-z]{2,}$/i.test(word.text) ? [...word.text.slice(1)].map(letter => `-${letter}`) : [];
            if (flag) flags.add(flag === '-recurse' ? '-r' : flag);
            else if (key) {
                const value = words[++index];
                if (!value) fail(call, 'usage', `${word.text} needs a value`);
                options.set(key, [...(options.get(key) ?? []), value.text]);
            } else if (letters.length && letters.every(letter => command.flags?.includes(letter)))
                for (const letter of letters) flags.add(letter);
            else fail(call, 'usage', `unknown option ${word.text}`);
        } else values.push(...expand(state, word));
    }
    return command.run(call);
}

interface Target {
    path: string;
    append: boolean;
}

interface Stage {
    words: Word[];
    /** Where the mistakes of this command go instead of the screen. */
    errors?: Target | 'stdout';
}

function readPipeline(tokens: readonly Token[]) {
    const stages: Stage[] = [{words: []}];
    let target: Target | undefined;
    for (let index = 0; index < tokens.length; index++) {
        const token = tokens[index];
        const stage = stages.at(-1)!;
        if ('word' in token) {
            if (target || stage.errors) {
                throw new ShellError('usage', 'syntax error: nothing is expected after the file name');
            }
            stage.words.push(token.word);
        } else if (token.operator === '|') {
            if (target) throw new ShellError('usage', 'syntax error near |');
            stages.push({words: []});
        } else if (token.operator === '2>&1') {
            stage.errors = 'stdout';
        } else {
            const next = tokens[++index];
            const forErrors = token.operator.startsWith('2');
            if (!next || !('word' in next) || (forErrors ? stage.errors : target)) {
                throw new ShellError('usage', `syntax error near ${token.operator}`);
            }
            const found = {path: next.word.text, append: token.operator.endsWith('>>')};
            if (forErrors) stage.errors = found;
            else target = found;
        }
    }
    if (stages.some(stage => stage.words.length === 0)) {
        throw new ShellError('usage', 'syntax error: a command is missing');
    }
    return {stages, target};
}

/** The shell opens the file before the command starts, so `cat a.txt > a.txt` loses the text. */
function openTarget(state: ShellState, {path, append}: Target): (text: string) => void {
    const before = (append && state.files.get(resolvePath(state, path))) || '';
    writeFile(state, 'shell', path, before);
    return text => writeFile(state, 'shell', path, before + text);
}

function report(state: ShellState, error: unknown) {
    if (!(error instanceof ShellError)) throw error;
    state.stderr += `${error.message}\n`;
    state.problem = error.problem;
    state.code = error.code;
}

/** One command of a pipeline; a failed one passes on nothing, and the next still runs, as in bash. */
function runStage(state: ShellState, {words, errors}: Stage, stdin: string | undefined): string {
    if (!errors) {
        try {
            return runCommand(state, words, stdin);
        } catch (error) {
            report(state, error);
            return '';
        }
    }
    const {stderr, problem} = state;
    const save = errors === 'stdout' ? undefined : openTarget(state, errors);
    let output = '';
    state.stderr = '';
    try {
        output = runCommand(state, words, stdin);
    } catch (error) {
        report(state, error);
    }
    const mistakes = state.stderr;
    state.stderr = stderr;
    state.problem = problem;
    save?.(mistakes);
    return save ? output : output + mistakes;
}

/** One pipeline: `cat log.txt | grep error > found.txt`. Mistakes go to `stderr` of the state. */
function runPipeline(state: ShellState, tokens: readonly Token[]): string {
    try {
        const {stages, target} = readPipeline(tokens);
        const save = target && openTarget(state, target);
        let output: string | undefined;
        for (const stage of stages) output = runStage(state, stage, output);
        if (!save) return output ?? '';
        save(output ?? '');
    } catch (error) {
        report(state, error);
    }
    return '';
}

/** `$env:NAME = "value"` of PowerShell. */
function assignVariable(state: ShellState, source: string): boolean {
    const match = /^\s*\$env:(\w+)\s*(\+?)=([\s\S]*)$/i.exec(source);
    if (!match) return false;
    const [value, ...rest] = tokenize(match[3], lookupIn(state));
    if (rest.length || (value && !('word' in value)))
        throw new ShellError('usage', 'syntax error: one value is expected');
    const name = knownName(state, match[1]);
    const before = match[2] ? (state.env.get(name)?.value ?? '') : '';
    state.env.set(name, {value: before + (value ? value.word.text : ''), exported: true});
    state.code = 0;
    return true;
}

/** Runs a line with its `&&`, `||` and `;` and returns what it printed. */
function execute(state: ShellState, line: string): string {
    let output = '';
    try {
        const parts: {link: string; source: string}[] = [];
        let start = 0;
        let link = ';';
        for (const token of tokenize(line)) {
            if (!('operator' in token) || !links.includes(token.operator)) continue;
            parts.push({link, source: line.slice(start, token.start)});
            start = token.end;
            link = token.operator;
        }
        parts.push({link, source: line.slice(start)});
        if (parts.length > 1 && link === ';' && !parts.at(-1)!.source.trim()) parts.pop();
        if (parts.some(part => !part.source.trim()))
            throw new ShellError('usage', 'syntax error: a command is missing');
        for (const part of parts) {
            if ((part.link === '&&' && state.code !== 0) || (part.link === '||' && state.code === 0)) continue;
            // Variables get their values only now: an earlier part may have changed them.
            if (assignVariable(state, part.source)) continue;
            const tokens = tokenize(part.source, lookupIn(state));
            try {
                if (tokens.length) output += runPipeline(state, tokens);
            } catch (error) {
                if (error instanceof ScriptExit) throw new ScriptExit(output);
                throw error;
            }
        }
    } catch (error) {
        report(state, error);
    }
    return output;
}

/** Keeps what the learner wrote in the editor. */
function saveEdit(state: ShellState, path: string, text: string): string {
    state.code = 0;
    try {
        if (text.length > maxEditorLength) throw new ShellError('unsupported', `nano: ${path}: File too large`);
        writeFile(state, 'nano', path, text.replace(/\n?$/, '\n'));
    } catch (error) {
        report(state, error);
    }
    return '';
}

/** Runs one typed line; a mistake becomes a message, never an exception. */
export function runLine(state: ShellState, command: string): ShellStep {
    const {cwd} = state;
    state.stderr = '';
    state.problem = undefined;
    state.echoed = false;
    state.budget = maxCommandsPerLine;
    const edit = readEdit(command);
    state.history.push(edit?.command ?? command);
    const stdout = edit?.text === undefined ? execute(state, command) : saveEdit(state, edit.path, edit.text);
    return {
        command: edit?.command ?? command,
        cwd,
        stdout,
        stderr: state.stderr,
        problem: state.problem,
        code: state.code,
        echoed: state.echoed,
    };
}

/** The saved work is the list of typed lines; the computer is rebuilt from it every time. */
export function readCommands(source: string): string[] {
    return source
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean)
        .slice(0, maxTerminalCommands);
}

/** What was prepared looks as if others had done it. */
function startFresh(state: ShellState) {
    state.cwd = state.setup.cwd;
    state.previousCwd = undefined;
    state.code = 0;
    state.written.clear();
    state.requests = [];
    state.history = [];
}

/** A computer ready for the learner and the way to type on it. */
export function createSession(setup: TerminalSetup) {
    const state = createShell(setup);
    for (const line of setup.prepare ?? []) runLine(state, line);
    if (setup.prepare) startFresh(state);
    return {state, run: (line: string) => runLine(state, line)};
}

export function replay(setup: TerminalSetup, source: string): {state: ShellState; steps: ShellStep[]} {
    const {state, run} = createSession(setup);
    return {state, steps: readCommands(source).map(run)};
}

/** The folder as a prompt shows it: the home folder becomes `~`. */
export function shortPath(setup: TerminalSetup, path: string): string {
    return path === setup.home || isInside(path, setup.home) ? '~' + path.slice(setup.home.length) : path;
}
