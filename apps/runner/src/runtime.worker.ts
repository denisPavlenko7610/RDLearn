import {WasmSharpModule} from '@wasmsharp/core';
import type {RunResult} from '@wasmsharp/core';
import {capOutput, maxStderrLength, maxStdoutLength} from './output-cap';
import {encodeStdinLine, splitStdinLines} from './stdin';

type ArithmeticTest = { name: string; left: number; right: number; expected: number };
type ConsoleOutputTest = { name: string; expectedStdout: string };
type RunnerTest = ArithmeticTest | ConsoleOutputTest;
type Request = { id: string; action: 'run' | 'check'; source: string; stdin?: string; tests?: RunnerTest[] };
type Response = {
    id: string;
    status: string;
    stdout: string;
    stderr: string;
    diagnostics: { id: string; message: string; line: number; column: number; severity: string }[];
    tests: {
        name: string;
        passed: boolean;
        expected: number | string;
        actual: number | string | null;
        error?: string
    }[];
    durationMs: number
};

const runtimeReady = WasmSharpModule.initializeAsync({disableWebWorker: true});
void runtimeReady.then(
    () => self.postMessage({type: 'startup-ready'}),
    () => self.postMessage({type: 'startup-failure'}),
);

function getPosition(source: string, offset: number) {
    const lines = source.slice(0, offset).split('\n');
    return {line: lines.length, column: (lines.at(-1)?.length ?? 0) + 1};
}

function createStdinCompatibilitySource(stdin: string, stderrMarker: string): string {
    const encodedLines = splitStdinLines(stdin).map(line => `"${encodeStdinLine(line)}"`).join(', ');
    return `
internal static class __RDLearnInput
{
    private static readonly string[] Lines = new string[] { ${encodedLines} };
    private static int _position;

    public static string ReadLine()
    {
        if (_position >= Lines.Length) return null;
        return global::System.Text.Encoding.UTF8.GetString(
            global::System.Convert.FromBase64String(Lines[_position++]));
    }
}

internal sealed class __RDLearnErrorWriter : global::System.IO.TextWriter
{
    private readonly string _marker;
    public __RDLearnErrorWriter(string marker) => _marker = marker;
    public override global::System.Text.Encoding Encoding => global::System.Text.Encoding.UTF8;
    private void WriteRecord(string value)
    {
        var encoded = global::System.Convert.ToBase64String(global::System.Text.Encoding.UTF8.GetBytes(value));
        global::System.Console.WriteLine(_marker + encoded);
    }
    public override void Write(string value) => WriteRecord(value ?? string.Empty);
    public override void Write(char value) => WriteRecord(value.ToString());
    public override void WriteLine(string value) => WriteRecord((value ?? string.Empty) + "\\n");
    public override void WriteLine() => WriteRecord("\\n");
}

internal static class __RDLearnConsole
{
    public static global::System.IO.TextWriter Error { get; } = new __RDLearnErrorWriter(${JSON.stringify(stderrMarker)});
    public static string ReadLine() => __RDLearnInput.ReadLine();
    public static void WriteLine() => global::System.Console.WriteLine(string.Empty);
    public static void WriteLine(string value) => global::System.Console.WriteLine(value);
    public static void WriteLine<T>(T value) =>
        global::System.Console.WriteLine(value is null ? string.Empty : value.ToString());
}
`;
}

function separateStderr(stdout: string, stderr: string, marker: string): {stdout: string; stderr: string} {
    let capturedStderr = '';
    const lines = stdout.split(/(\r\n|\n|\r)/);
    const cleanStdout: string[] = [];
    for (let index = 0; index < lines.length; index += 2) {
        const line = lines[index];
        const lineEnding = lines[index + 1] ?? '';
        if (line.startsWith(marker)) {
            const binary = atob(line.slice(marker.length));
            const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
            capturedStderr += new TextDecoder().decode(bytes);
        } else cleanStdout.push(line, lineEnding);
    }
    return {stdout: cleanStdout.join(''), stderr: stderr + capturedStderr};
}

self.onmessage = async (event: MessageEvent<Request>) => {
    const request = event.data;
    const start = performance.now();
    const result: Response = {
        id: request.id,
        status: 'failed',
        stdout: '',
        stderr: '',
        diagnostics: [],
        tests: [],
        durationMs: 0
    };
    try {
        const runtime = await runtimeReady;
        const tests = request.tests ?? [];
        const isConsoleProgram = tests.length > 0 && tests.every((test): test is ConsoleOutputTest => 'expectedStdout' in test);
        const stderrMarker = `__RDLEARN_STDERR_${crypto.randomUUID()}__:`;
        const harness = request.action === 'check' && !isConsoleProgram
            ? `using System;\nvar __cases = new (string Name, int A, int B, int Expected)[] { ${tests.filter((test): test is ArithmeticTest => 'left' in test).map((t) => `(${JSON.stringify(t.name)}, ${t.left}, ${t.right}, ${t.expected})`).join(', ')} };\nforeach (var __case in __cases) { try { var __actual = Solution.Add(__case.A, __case.B); Console.WriteLine($"{__case.Name}|{__actual}"); } catch (Exception __error) { Console.WriteLine($"{__case.Name}|EX:{__error.GetType().Name}:{__error.Message}"); } }\n`
            : isConsoleProgram ? 'using System;\n'
                : 'using System;\nConsole.WriteLine("Hello, World!");\ntry { Console.WriteLine($"RDL:RUN:OK:{Solution.Add(19, 23)}"); } catch (Exception __error) { Console.WriteLine($"RDL:RUN:EX:{__error.GetType().Name}:{__error.Message}"); }\n';
        const consoleAlias = 'using Console = __RDLearnConsole;\n';
        const program = `${consoleAlias}${harness}${request.source}${createStdinCompatibilitySource(request.stdin ?? '', stderrMarker)}`;
        const userSourceOffset = consoleAlias.length + harness.length;
        const compilation = await runtime.createCompilationAsync(program);
        const diagnostics = await compilation.getDiagnosticsAsync();
        const errors = diagnostics.filter((d) => d.severity === 'Error');
        if (errors.length) {
            result.status = 'compile-error';
            result.diagnostics = errors.map((d) => ({
                ...getPosition(request.source, Math.max(0, d.location.start - userSourceOffset)),
                id: d.id,
                message: d.message,
                severity: d.severity
            }));
        } else {
            const runResult: RunResult = await compilation.run();
            if (!runResult.success) {
                result.status = 'compile-error';
                result.diagnostics = runResult.diagnostics.map((d) => ({
                    ...getPosition(request.source, Math.max(0, d.location.start - userSourceOffset)),
                    id: d.id,
                    message: d.message,
                    severity: d.severity
                }));
            } else {
                const streams = separateStderr(runResult.stdOut, runResult.stdErr, stderrMarker);
                const cappedStdout = capOutput(streams.stdout, maxStdoutLength);
                const outputLines = cappedStdout.split(/\r?\n/);
                result.stderr = capOutput(streams.stderr, maxStderrLength);
                if (request.action === 'check') {
                    if (isConsoleProgram) {
                        const normalizeNewlines = (value: string) => value.replace(/\r\n/g, '\n');
                        result.stdout = cappedStdout;
                        result.tests = tests.map((test) => ({
                            name: test.name,
                            passed: normalizeNewlines(streams.stdout) === normalizeNewlines((test as ConsoleOutputTest).expectedStdout),
                            expected: (test as ConsoleOutputTest).expectedStdout,
                            actual: cappedStdout,
                        }));
                    } else result.tests = tests.filter((test): test is ArithmeticTest => 'left' in test).map((test) => {
                        const line = outputLines.find((entry) => entry.startsWith(`${test.name}|`));
                        const exceptionPrefix = `${test.name}|EX:`;
                        const error = line?.startsWith(exceptionPrefix) ? line.slice(exceptionPrefix.length) : undefined;
                        const value = line && !error ? line.slice(test.name.length + 1) : undefined;
                        const actual = value === undefined ? null : Number(value);
                        return {
                            name: test.name,
                            passed: actual === test.expected && !error,
                            expected: test.expected,
                            actual, ...(error ? {error} : {})
                        };
                    });
                    result.status = result.tests.every((test) => test.passed) ? 'passed' : 'failed-tests';
                } else if (isConsoleProgram) {
                    result.status = 'success';
                    result.stdout = cappedStdout;
                } else {
                    const failure = outputLines.find((line) => line.startsWith('RDL:RUN:EX:'));
                    const success = outputLines.find((line) => line.startsWith('RDL:RUN:OK:'));
                    if (failure) {
                        result.status = 'runtime-error';
                        result.stderr = capOutput(failure.slice('RDL:RUN:EX:'.length), maxStderrLength);
                    } else {
                        result.status = 'success';
                        const displayLines = outputLines.filter((line) => line.length > 0).map((line) => line.startsWith('RDL:RUN:OK:') ? line.slice('RDL:RUN:OK:'.length) : line);
                        result.stdout = capOutput(success ? `${displayLines.join('\n')}\n` : cappedStdout, maxStdoutLength);
                    }
                }
            }
        }
    } catch (error) {
        result.status = 'runtime-error';
        result.stderr = capOutput(error instanceof Error ? `${error.name}: ${error.message}` : String(error), maxStderrLength);
    }
    result.durationMs = Math.round(performance.now() - start);
    self.postMessage(result);
};