import type {RunnerDiagnostic, RunnerResult, RunnerStatus, RunnerTestResult} from './language-runner';

export const runnerChannel = 'rdlearn-runner-v2';

type RunnerMessage =
    | {channel: typeof runnerChannel; type: 'loading' | 'startup-failure'}
    | {channel: typeof runnerChannel; type: 'ready'; parentStorageBlocked?: boolean}
    | ({channel: typeof runnerChannel; type: 'result'} & RunnerResult)
    | {channel: typeof runnerChannel; type: 'failure'; id: string; message: string}
    | {channel: typeof runnerChannel; type: 'cancelled'; id: string};

const runnerStatuses: RunnerStatus[] = [
    'success',
    'passed',
    'failed-tests',
    'input-changed',
    'compile-error',
    'runtime-error',
    'timeout',
    'cancelled',
];

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
    return typeof value === 'string' && value.length > 0;
}

function isNumberOrString(value: unknown): value is number | string {
    return typeof value === 'string' || typeof value === 'number';
}

function isRunnerDiagnostic(value: unknown): value is RunnerDiagnostic {
    return (
        isRecord(value) &&
        typeof value.id === 'string' &&
        typeof value.message === 'string' &&
        Number.isInteger(value.line) &&
        Number(value.line) > 0 &&
        Number.isInteger(value.column) &&
        Number(value.column) > 0 &&
        typeof value.severity === 'string'
    );
}

function isRunnerTestResult(value: unknown): value is RunnerTestResult {
    return (
        isRecord(value) &&
        typeof value.name === 'string' &&
        typeof value.passed === 'boolean' &&
        isNumberOrString(value.expected) &&
        (value.actual === null || isNumberOrString(value.actual)) &&
        (value.error === undefined || typeof value.error === 'string') &&
        (value.input === undefined || typeof value.input === 'string')
    );
}

function isRunnerResult(value: unknown): value is RunnerResult {
    return (
        isRecord(value) &&
        isNonEmptyString(value.id) &&
        typeof value.status === 'string' &&
        runnerStatuses.includes(value.status as RunnerStatus) &&
        (value.status === 'input-changed') === isNonEmptyString(value.changedInput) &&
        typeof value.stdout === 'string' &&
        typeof value.stderr === 'string' &&
        Array.isArray(value.diagnostics) &&
        value.diagnostics.every(isRunnerDiagnostic) &&
        Array.isArray(value.tests) &&
        value.tests.every(isRunnerTestResult) &&
        typeof value.durationMs === 'number' &&
        Number.isFinite(value.durationMs) &&
        value.durationMs >= 0
    );
}

export function isRunnerMessage(value: unknown): value is RunnerMessage {
    if (!isRecord(value) || value.channel !== runnerChannel || typeof value.type !== 'string') return false;

    switch (value.type) {
        case 'loading':
        case 'startup-failure':
            return true;
        case 'ready':
            return value.parentStorageBlocked === undefined || typeof value.parentStorageBlocked === 'boolean';
        case 'result':
            return isRunnerResult(value);
        case 'failure':
            return isNonEmptyString(value.id) && typeof value.message === 'string';
        case 'cancelled':
            return isNonEmptyString(value.id);
        default:
            return false;
    }
}
