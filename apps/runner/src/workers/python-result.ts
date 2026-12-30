import type {Execution} from './check.ts';
import {capOutput, maxStderrLength, maxStdoutLength} from './output-cap.ts';

/** What python-harness.py tells about a finished program. */
export interface PythonResult {
    outcome: Execution['outcome'];
    stdout: string;
    stderr: string;
    message: string;
    line: number;
    column: number;
}

export function toExecution({outcome, stdout, stderr, message, line, column}: PythonResult): Execution {
    const compileError = outcome === 'compile-error';
    return {
        outcome,
        stdout: capOutput(stdout, maxStdoutLength),
        fullStdout: stdout,
        stderr: capOutput(compileError ? stderr : stderr + message, maxStderrLength),
        diagnostics: compileError ? [{id: 'Python', message, line, column, severity: 'Error'}] : [],
    };
}
