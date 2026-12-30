import {isRunnerLanguage, type RunnerLanguage} from './languages.ts';

export type {RunnerLanguage};

export const runnerChannel = 'rdlearn-runner-v2';

export type RunnerAction = 'run' | 'check';

export type RunnerStatus = (typeof runnerStatuses)[number];

export interface RunnerDiagnostic {
    id: string;
    message: string;
    line: number;
    column: number;
    severity: string;
}

export interface RunnerTestResult {
    name: string;
    passed: boolean;
    expected: number | string;
    actual: number | string | null;
    error?: string;
    /** Lines the check put into the learner's code before this run. */
    input?: string;
}

/** A chart that a program has drawn: a PNG in base64 and the title of the chart for those who do not see it. */
export interface RunnerPicture {
    data: string;
    title: string;
}

export interface RunnerResult {
    id: string;
    status: RunnerStatus;
    stdout: string;
    stderr: string;
    diagnostics: RunnerDiagnostic[];
    tests: RunnerTestResult[];
    /** The line with data that the learner has to restore; set for input-changed. */
    changedInput?: string;
    pictures?: RunnerPicture[];
    durationMs: number;
}

export interface ArithmeticTest {
    name: string;
    left: number;
    right: number;
    expected: number;
}

export interface InputReplacement {
    from: string;
    to: string;
}

export interface ConsoleOutputTest {
    name: string;
    expectedStdout: string;
    replace?: InputReplacement[];
    /** SQL only: statements that add other data before the learner's code. */
    setup?: string;
    /** SQL only: a query after the learner's code; its result is compared instead of the learner's output. */
    query?: string;
    /** SQL only: the order of the rows does not matter. */
    anyOrder?: boolean;
    /** ASP.NET Core only: what is sent to the server, written like an .http file. */
    requests?: string;
}

export type RunnerTest = ArithmeticTest | ConsoleOutputTest;

export type RunnerRequest =
    | { channel: typeof runnerChannel; type: 'hello'; language?: RunnerLanguage }
    | { channel: typeof runnerChannel; type: 'cancel'; id: string }
    | {
    channel: typeof runnerChannel;
    type: 'run';
    id: string;
    source: string;
    /** Lines for the program, or requests to an ASP.NET Core server. */
    stdin?: string;
    /** SQL only: statements that create the database of the exercise. */
    database?: string;
    tests?: RunnerTest[];
}
    | {
    channel: typeof runnerChannel;
    type: 'check';
    id: string;
    source: string;
    stdin?: string;
    database?: string;
    tests: RunnerTest[];
};

export type RunnerReply =
    | { type: 'loading' | 'startup-failure' }
    | { type: 'ready'; parentStorageBlocked?: boolean }
    | ({ type: 'result' } & RunnerResult)
    | { type: 'failure'; id: string; message: string }
    | { type: 'cancelled'; id: string };

export type RunnerMessage = { channel: typeof runnerChannel } & RunnerReply;

const runnerStatuses = [
    'success',
    'passed',
    'failed-tests',
    'input-changed',
    'compile-error',
    'runtime-error',
    'timeout',
    'cancelled',
] as const;

export const maxStdinLength = 32_000;

export function isStdinWithinLimit(stdin: unknown): stdin is string {
    return typeof stdin === 'string' && stdin.length <= maxStdinLength;
}

function isInputReplacement(value: unknown): value is InputReplacement {
    if (typeof value !== 'object' || value === null) return false;
    const {from, to} = value as Record<string, unknown>;
    return typeof from === 'string' && from.length > 0 && typeof to === 'string';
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
        (value.replace === undefined || (Array.isArray(value.replace) && value.replace.every(isInputReplacement))) &&
        isOptionalText(value.setup) &&
        isOptionalText(value.query) &&
        isOptionalText(value.requests) &&
        (value.anyOrder === undefined || typeof value.anyOrder === 'boolean')
    );
}

function isRunnerTest(value: unknown): value is RunnerTest {
    return isArithmeticTest(value) || isConsoleOutputTest(value);
}

export function isRunnerRequest(value: unknown): value is RunnerRequest {
    if (!isRecord(value) || value.channel !== runnerChannel || typeof value.type !== 'string') return false;

    if (value.type === 'hello') {
        return value.language === undefined || isRunnerLanguage(value.language);
    }
    if (value.type === 'cancel') return isNonEmptyString(value.id);
    if (value.type !== 'run' && value.type !== 'check') return false;
    if (!isNonEmptyString(value.id) || typeof value.source !== 'string') return false;
    if (value.stdin !== undefined && !isStdinWithinLimit(value.stdin)) return false;
    if (!isOptionalText(value.database)) return false;
    if (value.type === 'check' && !Array.isArray(value.tests)) return false;
    return value.tests === undefined || (Array.isArray(value.tests) && value.tests.every(isRunnerTest));
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isOptionalText(value: unknown): value is string | undefined {
    return value === undefined || (typeof value === 'string' && value.length <= maxStdinLength);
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

function isRunnerPicture(value: unknown): value is RunnerPicture {
    return (
        isRecord(value) &&
        typeof value.data === 'string' &&
        /^[A-Za-z0-9+/]+={0,2}$/.test(value.data) &&
        typeof value.title === 'string'
    );
}

export function isRunnerResult(value: unknown): value is RunnerResult {
    return (
        isRecord(value) &&
        isNonEmptyString(value.id) &&
        typeof value.status === 'string' &&
        (runnerStatuses as readonly string[]).includes(value.status) &&
        (value.status === 'input-changed') === isNonEmptyString(value.changedInput) &&
        typeof value.stdout === 'string' &&
        typeof value.stderr === 'string' &&
        Array.isArray(value.diagnostics) &&
        value.diagnostics.every(isRunnerDiagnostic) &&
        Array.isArray(value.tests) &&
        value.tests.every(isRunnerTestResult) &&
        (value.pictures === undefined || (Array.isArray(value.pictures) && value.pictures.every(isRunnerPicture))) &&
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