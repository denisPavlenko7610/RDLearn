import type {RunnerResult} from '../../../../../packages/runner-protocol/protocol.ts';
import type {ServiceStatus} from './computer.ts';
import {isDockerRight, type DockerGoal} from './docker/goal.ts';
import {isRepositoryRight, type RepositoryGoal} from './git/goal.ts';
import {hasHeaders, isSameBody} from './network-commands.ts';
import {replay, runLine, type ShellState, type ShellStep, type TerminalSetup} from './shell.ts';

/** What must be true after the learner's commands. Every named condition has to hold. */
export interface TerminalGoal {
    id: string;
    /** The goal in the learner's words, shown in the result. */
    title: string;
    cwd?: string;
    exists?: string[];
    missing?: string[];
    /** The exact text of files; the last line break does not matter. */
    contents?: Record<string, string>;
    running?: number[];
    stopped?: number[];
    /** Text that must be gone from files, such as a secret in a script. */
    lacks?: Record<string, string>;
    /** Rights as in chmod: `{"/srv/key.txt": "600"}`. */
    modes?: Record<string, string>;
    owners?: Record<string, string>;
    /** Exported variables of the terminal. */
    env?: Record<string, string>;
    services?: Record<string, {status?: ServiceStatus; enabled?: boolean}>;
    /** What reached the hosts; with `times` exactly so often. */
    requests?: {
        method: string;
        url: string;
        body?: string;
        headers?: Record<string, string>;
        status?: number;
        times?: number;
    }[];
    /** What the repositories became, by the folder or by the address of the server. */
    git?: Record<string, RepositoryGoal>;
    docker?: DockerGoal;
    /** Text that some command printed; what `echo` prints does not count. */
    printed?: string;
}

const trimEnd = (text: string) => text.replace(/\n+$/, '');

export function isGoalReached(goal: TerminalGoal, state: ShellState, steps: readonly ShellStep[]): boolean {
    const {files, processes} = state;
    const runs = (pid: number) => processes.some(process => process.pid === pid);
    return (
        (goal.cwd === undefined || state.cwd === goal.cwd) &&
        (goal.exists ?? []).every(path => files.has(path)) &&
        (goal.missing ?? []).every(path => !files.has(path)) &&
        Object.entries(goal.contents ?? {}).every(([path, text]) => {
            const actual = files.get(path);
            return typeof actual === 'string' && trimEnd(actual) === trimEnd(text);
        }) &&
        (goal.running ?? []).every(runs) &&
        !(goal.stopped ?? []).some(runs) &&
        Object.entries(goal.lacks ?? {}).every(([path, text]) => {
            const actual = files.get(path);
            return typeof actual === 'string' && !actual.includes(text);
        }) &&
        Object.entries(goal.modes ?? {}).every(([path, mode]) => state.access.get(path)?.mode === parseInt(mode, 8)) &&
        Object.entries(goal.owners ?? {}).every(([path, owner]) => state.access.get(path)?.owner === owner) &&
        Object.entries(goal.env ?? {}).every(([name, value]) => {
            const variable = state.env.get(name);
            return variable?.exported && variable.value === value;
        }) &&
        Object.entries(goal.services ?? {}).every(([name, {status, enabled}]) => {
            const service = state.services.find(item => item.name === name);
            return (
                service !== undefined &&
                (status === undefined || service.status === status) &&
                (enabled === undefined || (service.enabled ?? false) === enabled)
            );
        }) &&
        (goal.requests ?? []).every(wanted => {
            const found = state.requests.filter(
                request =>
                    request.method === wanted.method &&
                    request.url === wanted.url &&
                    (wanted.status === undefined || request.status === wanted.status) &&
                    (wanted.body === undefined || isSameBody(request.body, wanted.body)) &&
                    hasHeaders(request.headers, wanted.headers),
            ).length;
            return wanted.times === undefined ? found > 0 : found === wanted.times;
        }) &&
        Object.entries(goal.git ?? {}).every(([place, wanted]) => isRepositoryRight(state, place, wanted)) &&
        (goal.docker === undefined || isDockerRight(state, goal.docker, runLine)) &&
        (goal.printed === undefined || steps.some(step => !step.echoed && step.stdout.includes(goal.printed!)))
    );
}

/** Checks the state after the commands, not the commands: any way that leads there is right. */
export function checkTerminal(
    id: string,
    setup: TerminalSetup,
    goals: readonly TerminalGoal[],
    source: string,
): RunnerResult {
    const started = performance.now();
    const {state, steps} = replay(setup, source);
    const tests = goals.map(goal => {
        const passed = isGoalReached(goal, state, steps);
        return {name: goal.id, passed, expected: goal.title, actual: passed ? goal.title : null};
    });
    return {
        id,
        status: tests.every(test => test.passed) ? 'passed' : 'failed-tests',
        stdout: '',
        stderr: '',
        diagnostics: [],
        tests,
        durationMs: Math.round(performance.now() - started),
    };
}
