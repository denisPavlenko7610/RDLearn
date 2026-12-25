export type RunnerStatus =
    | 'success'
    | 'passed'
    | 'failed-tests'
    | 'input-changed'
    | 'compile-error'
    | 'runtime-error'
    | 'timeout'
    | 'cancelled';

export type RunnerAction = 'run' | 'check';

/** The languages the runner can execute. */
export type RunnerLanguage = 'csharp' | 'python';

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

export interface RunnerResult {
    id: string;
    status: RunnerStatus;
    stdout: string;
    stderr: string;
    diagnostics: RunnerDiagnostic[];
    tests: RunnerTestResult[];
    /** The line with data that the learner has to restore; set for input-changed. */
    changedInput?: string;
    durationMs: number;
}

export interface RunnerRequest {
    id: string;
    source: string;
    stdin?: string;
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
}

export type RunnerTest = ArithmeticTest | ConsoleOutputTest;

export interface RunnerCheckRequest extends RunnerRequest {
    tests: RunnerTest[];
}

export interface LanguageRunner {
    initialize(): Promise<void>;
    run(request: RunnerRequest): Promise<RunnerResult>;
    check(request: RunnerCheckRequest): Promise<RunnerResult>;
    cancel(requestId: string): void;
    dispose(): void;
}
