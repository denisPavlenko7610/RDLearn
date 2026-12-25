import {isStdinWithinLimit} from './stdin.ts';
import {isReplacement, type Replacement} from './test-inputs.ts';

export const runnerChannel = 'rdlearn-runner-v2';

export type RunnerLanguage = 'csharp' | 'python';

export type ArithmeticTest = {
    name: string;
    left: number;
    right: number;
    expected: number;
};
export type ConsoleOutputTest = {name: string; expectedStdout: string; replace?: Replacement[]};
export type RunnerTest = ArithmeticTest | ConsoleOutputTest;

type RunnerRequest =
    | {channel: typeof runnerChannel; type: 'hello'; language?: RunnerLanguage}
    | {channel: typeof runnerChannel; type: 'cancel'; id: string}
    | {
          channel: typeof runnerChannel;
          type: 'run';
          id: string;
          source: string;
          stdin?: string;
          tests?: RunnerTest[];
      }
    | {
          channel: typeof runnerChannel;
          type: 'check';
          id: string;
          source: string;
          stdin?: string;
          tests: RunnerTest[];
      };

const workerStatuses = [
    'success',
    'passed',
    'failed-tests',
    'input-changed',
    'compile-error',
    'runtime-error',
    'timeout',
    'cancelled',
] as const;

export type WorkerResult = {
    id: string;
    status: (typeof workerStatuses)[number];
    stdout: string;
    stderr: string;
    diagnostics: {
        id: string;
        message: string;
        line: number;
        column: number;
        severity: string;
    }[];
    tests: {
        name: string;
        passed: boolean;
        expected: number | string;
        actual: number | string | null;
        error?: string;
        /** Lines the check put into the learner's code before this run. */
        input?: string;
    }[];
    /** The line with data that the learner has to restore; set for input-changed. */
    changedInput?: string;
    /** The runtime is damaged; the frame replaces the worker before the next request. */
    restartRequired?: true;
    durationMs: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
    return typeof value === 'string' && value.length > 0;
}

function isArithmeticTest(value: unknown): value is ArithmeticTest {
    return (
        isRecord(value) &&
        typeof value.name === 'string' &&
        Number.isInteger(value.left) &&
        Number.isInteger(value.right) &&
        Number.isInteger(value.expected)
    );
}

function isConsoleOutputTest(value: unknown): value is ConsoleOutputTest {
    return (
        isRecord(value) &&
        typeof value.name === 'string' &&
        typeof value.expectedStdout === 'string' &&
        (value.replace === undefined || (Array.isArray(value.replace) && value.replace.every(isReplacement)))
    );
}

function isRunnerTest(value: unknown): value is RunnerTest {
    return isArithmeticTest(value) || isConsoleOutputTest(value);
}

function isRunnerTestResult(value: unknown): boolean {
    return (
        isRecord(value) &&
        typeof value.name === 'string' &&
        typeof value.passed === 'boolean' &&
        (typeof value.expected === 'string' || typeof value.expected === 'number') &&
        (value.actual === null || typeof value.actual === 'string' || typeof value.actual === 'number') &&
        (value.error === undefined || typeof value.error === 'string') &&
        (value.input === undefined || typeof value.input === 'string')
    );
}

export function isRunnerRequest(value: unknown): value is RunnerRequest {
    if (!isRecord(value) || value.channel !== runnerChannel || typeof value.type !== 'string') return false;

    if (value.type === 'hello') {
        return value.language === undefined || value.language === 'csharp' || value.language === 'python';
    }
    if (value.type === 'cancel') return isNonEmptyString(value.id);
    if (value.type !== 'run' && value.type !== 'check') return false;
    if (!isNonEmptyString(value.id) || typeof value.source !== 'string') return false;
    if (value.stdin !== undefined && !isStdinWithinLimit(value.stdin)) return false;
    if (value.type === 'check' && !Array.isArray(value.tests)) return false;
    return value.tests === undefined || (Array.isArray(value.tests) && value.tests.every(isRunnerTest));
}

export function isWorkerLifecycleMessage(value: unknown): value is {type: 'startup-ready' | 'startup-failure'} {
    return isRecord(value) && (value.type === 'startup-ready' || value.type === 'startup-failure');
}

export function isWorkerResult(value: unknown): value is WorkerResult {
    return (
        isRecord(value) &&
        isNonEmptyString(value.id) &&
        typeof value.status === 'string' &&
        (workerStatuses as readonly string[]).includes(value.status) &&
        (value.status === 'input-changed') === isNonEmptyString(value.changedInput) &&
        (value.restartRequired === undefined || value.restartRequired === true) &&
        typeof value.stdout === 'string' &&
        typeof value.stderr === 'string' &&
        Array.isArray(value.diagnostics) &&
        value.diagnostics.every(
            diagnostic =>
                isRecord(diagnostic) &&
                typeof diagnostic.id === 'string' &&
                typeof diagnostic.message === 'string' &&
                Number.isInteger(diagnostic.line) &&
                Number(diagnostic.line) > 0 &&
                Number.isInteger(diagnostic.column) &&
                Number(diagnostic.column) > 0 &&
                typeof diagnostic.severity === 'string',
        ) &&
        Array.isArray(value.tests) &&
        value.tests.every(isRunnerTestResult) &&
        typeof value.durationMs === 'number' &&
        Number.isFinite(value.durationMs) &&
        value.durationMs >= 0
    );
}
