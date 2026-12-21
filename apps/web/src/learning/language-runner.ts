export type RunnerStatus =
    'success' | 'passed' | 'failed-tests' | 'compile-error' | 'runtime-error' | 'timeout' | 'cancelled';

export type RunnerAction = 'run' | 'check';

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
}

export interface RunnerResult {
    id: string;
    status: RunnerStatus;
    stdout: string;
    stderr: string;
    diagnostics: RunnerDiagnostic[];
    tests: RunnerTestResult[];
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

export interface ConsoleOutputTest {
    name: string;
    expectedStdout: string;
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
