import {ShellError, demandRead, mayReach, resolvePath, type ShellProblem, type ShellState} from './computer.ts';

export interface Call {
    state: ShellState;
    name: string;
    /** Values that are not options, with patterns already expanded. */
    values: string[];
    flags: ReadonlySet<string>;
    /** An option may be repeated, as `-H` of curl. */
    options: ReadonlyMap<string, string[]>;
    stdin?: string;
    /** The exit code of the command before this one. */
    lastCode: number;
}

export interface Command {
    names: string[];
    usage: string;
    /** Options without a value. A lower-case one is also accepted in upper case. */
    flags?: string[];
    /** Options followed by a value. */
    options?: string[];
    /** The words go to the command as typed. */
    raw?: true;
    run: (call: Call) => string;
}

export const lines = (text: string) => (text ? text.replace(/\n$/, '').split('\n') : []);
export const joinLines = (items: readonly (string | number)[]) => items.map(item => `${item}\n`).join('');

export function fail(call: Call, problem: ShellProblem, message: string, code?: number): never {
    throw new ShellError(problem, `${call.name}: ${message}`, code);
}

export function need(call: Call, count: number) {
    if (call.values.length < count) fail(call, 'usage', 'missing operand');
}

export function option(call: Call, ...names: string[]): string | undefined {
    return names.map(name => call.options.get(name)?.at(-1)).find(value => value !== undefined);
}

export function numberOption(call: Call, ...names: string[]): number | undefined {
    const text = option(call, ...names);
    if (text === undefined) return undefined;
    if (!/^\d+$/.test(text)) fail(call, 'usage', `invalid number: ${text}`);
    return Number(text);
}

export function existing(call: Call, path: string): string {
    const full = resolvePath(call.state, path);
    if (!mayReach(call.state, full)) fail(call, 'permission', `${path}: Permission denied`);
    if (!call.state.files.has(full)) fail(call, 'path', `${path}: No such file or directory`);
    return full;
}

export function readFile(call: Call, path: string): string {
    const full = existing(call, path);
    const text = call.state.files.get(full);
    if (text === null || text === undefined) fail(call, 'folder', `${path}: Is a directory`);
    demandRead(call.state, call.name, path, full);
    return text;
}

/** The text of the named files, or what came through the pipe. */
export function input(call: Call, paths: readonly string[]): string {
    if (paths.length > 0) return paths.map(path => readFile(call, path)).join('');
    if (call.stdin === undefined) fail(call, 'usage', 'missing file name');
    return call.stdin;
}

export function demandRoot(call: Call) {
    if (call.state.user !== 'root') fail(call, 'permission', 'Access denied: administrator rights are required');
}
