import {isStdinWithinLimit} from './stdin.ts';

export const runnerChannel = 'rdlearn-runner-v1';

type ArithmeticTest = {
    name: string;
    left: number;
    right: number;
    expected: number;
};
type ConsoleOutputTest = {name: string; expectedStdout: string};
type RunnerTest = ArithmeticTest | ConsoleOutputTest;

type RunnerRequest =
    | {channel: typeof runnerChannel; type: 'hello'}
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

type WorkerStatus = 'success' | 'passed' | 'failed-tests' | 'compile-error' | 'runtime-error' | 'timeout' | 'cancelled';

type WorkerResult = {
    id: string;
    status: WorkerStatus;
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
    }[];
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
    return isRecord(value) && typeof value.name === 'string' && typeof value.expectedStdout === 'string';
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
        (value.error === undefined || typeof value.error === 'string')
    );
}

export function isRunnerRequest(value: unknown): value is RunnerRequest {
    if (!isRecord(value) || value.channel !== runnerChannel || typeof value.type !== 'string') return false;

    if (value.type === 'hello') return true;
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
        ['success', 'passed', 'failed-tests', 'compile-error', 'runtime-error', 'timeout', 'cancelled'].includes(
            value.status,
        ) &&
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
