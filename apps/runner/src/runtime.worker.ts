import {WasmSharpModule} from '@wasmsharp/core';
import type {RunResult} from '@wasmsharp/core';
import {capOutput, maxProducedLength, maxProducedLines, maxStderrLength, maxStdoutLength} from './output-cap';
import type {ArithmeticTest, ConsoleOutputTest, RunnerTest, WorkerResult} from './protocol';
import {encodeStdinLine, splitStdinLines} from './stdin';
import {findUnusableInput, replaceInputs} from './test-inputs';

type Request = { id: string; action: 'run' | 'check'; source: string; stdin?: string; tests?: RunnerTest[] };
type Execution = Pick<WorkerResult, 'stdout' | 'stderr' | 'diagnostics'> & {
    /** Output before it was shortened for display; comparisons need all of it. */
    fullStdout: string;
    outcome: 'completed' | 'compile-error' | 'runtime-error';
};

const runtimeStoppedMessage =
    'Программа остановила среду C#, поэтому среда запускается заново. ' +
    'Частая причина: метод или свойство без конца вызывает само себя.';

const runtimeReady = WasmSharpModule.initializeAsync({disableWebWorker: true});
void runtimeReady.then(
    () => self.postMessage({type: 'startup-ready'}),
    () => self.postMessage({type: 'startup-failure'}),
);

/** Learners write Console; the alias and other types behind it are ours. */
function hideInternalNames(message: string): string {
    return message.replaceAll('__RDLearn', '');
}

function getPosition(source: string, offset: number) {
    const lines = source.slice(0, offset).split('\n');
    return {line: lines.length, column: (lines.at(-1)?.length ?? 0) + 1};
}

function createConsoleCompatibilitySource(stdin: string, stdoutMarker: string, stderrMarker: string): string {
    const encodedLines = splitStdinLines(stdin).map(line => `"${encodeStdinLine(line)}"`).join(', ');
    return `
internal static class __RDLearnStartup
{
    // Without this, 2.5 prints as "2,5" for learners with a Russian browser and correct solutions fail.
    [global::System.Runtime.CompilerServices.ModuleInitializer]
    internal static void UseInvariantCulture() =>
        global::System.Globalization.CultureInfo.CurrentCulture = global::System.Globalization.CultureInfo.InvariantCulture;
}

internal sealed class __RDLearnOutputLimitException : global::System.Exception
{
    // Looks like a resource key, so the site shows its own explanation instead.
    public __RDLearnOutputLimitException() : base("Output_LimitExceeded") { }
}

internal static class __RDLearnOutput
{
    private static int _writes;
    private static int _length;

    public static void Count(string value)
    {
        _writes++;
        _length += value is null ? 0 : value.Length;
        if (_writes > ${maxProducedLines} || _length > ${maxProducedLength}) throw new __RDLearnOutputLimitException();
    }
}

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

internal sealed class __RDLearnRecordWriter : global::System.IO.TextWriter
{
    private readonly string _marker;
    public __RDLearnRecordWriter(string marker) => _marker = marker;
    public override global::System.Text.Encoding Encoding => global::System.Text.Encoding.UTF8;
    private void WriteRecord(string value)
    {
        __RDLearnOutput.Count(value);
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
    public static global::System.IO.TextWriter Error { get; } = new __RDLearnRecordWriter(${JSON.stringify(stderrMarker)});
    public static string ReadLine() => __RDLearnInput.ReadLine();
    public static void WriteLine() => WriteLine(string.Empty);
    public static void WriteLine(string value)
    {
        __RDLearnOutput.Count(value);
        global::System.Console.WriteLine(value);
    }
    public static void WriteLine<T>(T value) => WriteLine(value is null ? string.Empty : value.ToString());
    public static void WriteLine(string format, params object[] args) => WriteLine(string.Format(format, args));
    // The browser .NET build has no Console.Write, so such output travels as records.
    private static readonly global::System.IO.TextWriter Partial = new __RDLearnRecordWriter(${JSON.stringify(stdoutMarker)});
    public static void Write(string value) => Partial.Write(value);
    public static void Write<T>(T value) => Partial.Write(value is null ? string.Empty : value.ToString());
    public static void Write(string format, params object[] args) => Partial.Write(string.Format(format, args));
}
`;
}

function decodeRecord(encoded: string): string {
    const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    return new TextDecoder().decode(bytes);
}

function separateStreams(
    stdout: string,
    stderr: string,
    stdoutMarker: string,
    stderrMarker: string,
): {stdout: string; stderr: string} {
    let capturedStderr = '';
    const lines = stdout.split(/(\r\n|\n|\r)/);
    const cleanStdout: string[] = [];
    for (let index = 0; index < lines.length; index += 2) {
        const line = lines[index];
        const lineEnding = lines[index + 1] ?? '';
        if (line.startsWith(stderrMarker)) capturedStderr += decodeRecord(line.slice(stderrMarker.length));
        else if (line.startsWith(stdoutMarker)) cleanStdout.push(decodeRecord(line.slice(stdoutMarker.length)));
        else cleanStdout.push(line, lineEnding);
    }
    return {stdout: cleanStdout.join(''), stderr: stderr + capturedStderr};
}

async function execute(source: string, stdin: string, harness = 'using System;\n'): Promise<Execution> {
    const runtime = await runtimeReady;
    const stdoutMarker = `__RDLEARN_STDOUT_${crypto.randomUUID()}__:`;
    const stderrMarker = `__RDLEARN_STDERR_${crypto.randomUUID()}__:`;
    const prefix = `using Console = __RDLearnConsole;\n${harness}`;
    const compilation = await runtime.createCompilationAsync(
        prefix + source + createConsoleCompatibilitySource(stdin, stdoutMarker, stderrMarker),
    );
    const compileError = (diagnostics: RunResult['diagnostics']): Execution => ({
        outcome: 'compile-error',
        stdout: '',
        fullStdout: '',
        stderr: '',
        diagnostics: diagnostics.map((d) => ({
            ...getPosition(source, Math.max(0, d.location.start - prefix.length)),
            id: d.id,
            message: hideInternalNames(d.message),
            severity: d.severity,
        })),
    });

    const errors = (await compilation.getDiagnosticsAsync()).filter((d) => d.severity === 'Error');
    if (errors.length) return compileError(errors);
    const runResult: RunResult = await compilation.run();
    if (!runResult.success) return compileError(runResult.diagnostics);

    const streams = separateStreams(runResult.stdOut, runResult.stdErr, stdoutMarker, stderrMarker);
    return {
        // Console.Error is captured separately, so raw stderr means an unhandled exception.
        outcome: runResult.stdErr ? 'runtime-error' : 'completed',
        stdout: capOutput(streams.stdout, maxStdoutLength),
        fullStdout: streams.stdout,
        stderr: capOutput(hideInternalNames(streams.stderr), maxStderrLength),
        diagnostics: [],
    };
}

type Outcome = Omit<WorkerResult, 'id' | 'durationMs'>;

async function run(source: string, stdin: string): Promise<Outcome> {
    const {outcome, stdout, stderr, diagnostics} = await execute(source, stdin);
    return {status: outcome === 'completed' ? 'success' : outcome, stdout, stderr, diagnostics, tests: []};
}

/** Runs the program once per test and stops at the first failure. */
async function checkOutput(source: string, stdin: string, tests: ConsoleOutputTest[]): Promise<Outcome> {
    const changedInput = findUnusableInput(source, tests.flatMap((test) => test.replace ?? []));
    if (changedInput) {
        return {status: 'input-changed', changedInput, stdout: '', stderr: '', diagnostics: [], tests: []};
    }

    const normalizeNewlines = (value: string) => value.replace(/\r\n/g, '\n');
    const results: WorkerResult['tests'] = [];
    let first: Execution | undefined;
    for (const {name, expectedStdout, replace} of tests) {
        const execution = await execute(replaceInputs(source, replace ?? []), stdin);
        const {outcome, stdout, fullStdout, stderr, diagnostics} = execution;
        first ??= execution;
        const passed =
            outcome === 'completed' && normalizeNewlines(fullStdout) === normalizeNewlines(expectedStdout);
        // A program that fails as written has nothing to compare yet; with other data the learner needs to see which.
        if (outcome === 'completed' || replace) {
            results.push({
                name,
                passed,
                expected: expectedStdout,
                actual: stdout,
                ...(replace ? {input: replace.map(({to}) => to).join('\n')} : {}),
            });
        }
        if (!passed) {
            const status = outcome === 'completed' ? 'failed-tests' : outcome;
            return {status, stdout, stderr, diagnostics, tests: results};
        }
    }
    return {status: 'passed', stdout: first?.stdout ?? '', stderr: first?.stderr ?? '', diagnostics: [], tests: results};
}

async function checkArithmetic(source: string, stdin: string, tests: ArithmeticTest[]): Promise<Outcome> {
    const cases = tests.map((t) => `(${JSON.stringify(t.name)}, ${t.left}, ${t.right}, ${t.expected})`).join(', ');
    const harness = `using System;\nvar __cases = new (string Name, int A, int B, int Expected)[] { ${cases} };\nforeach (var __case in __cases) { try { var __actual = Solution.Add(__case.A, __case.B); Console.WriteLine($"{__case.Name}|{__actual}"); } catch (Exception __error) { Console.WriteLine($"{__case.Name}|EX:{__error.GetType().Name}:{__error.Message}"); } }\n`;
    const {outcome, stdout, stderr, diagnostics} = await execute(source, stdin, harness);
    if (outcome !== 'completed') return {status: outcome, stdout, stderr, diagnostics, tests: []};

    const lines = stdout.split(/\r?\n/);
    const results = tests.map((test) => {
        const line = lines.find((entry) => entry.startsWith(`${test.name}|`));
        const exceptionPrefix = `${test.name}|EX:`;
        const error = line?.startsWith(exceptionPrefix) ? line.slice(exceptionPrefix.length) : undefined;
        const value = line && !error ? line.slice(test.name.length + 1) : undefined;
        const actual = value === undefined ? null : Number(value);
        return {
            name: test.name,
            passed: actual === test.expected && !error,
            expected: test.expected,
            actual,
            ...(error ? {error} : {}),
        };
    });
    const status = results.every((test) => test.passed) ? 'passed' : 'failed-tests';
    return {status, stdout: '', stderr, diagnostics, tests: results};
}

async function handle({action, source, stdin = '', tests = []}: Request): Promise<Outcome> {
    if (action === 'run') return run(source, stdin);
    const outputTests = tests.filter((test): test is ConsoleOutputTest => 'expectedStdout' in test);
    if (tests.length > 0 && outputTests.length === tests.length) return checkOutput(source, stdin, outputTests);
    return checkArithmetic(source, stdin, tests.filter((test): test is ArithmeticTest => 'left' in test));
}

self.onmessage = async ({data: request}: MessageEvent<Request>) => {
    const start = performance.now();
    let outcome: Outcome;
    try {
        outcome = await handle(request);
    } catch (error) {
        // Exceptions of the program are part of its result. An error here means that the runtime itself stopped, for
        // example after endless recursion. It may hang or lose output later, so the frame has to replace this worker.
        console.error('C# runtime stopped', error);
        outcome = {
            status: 'runtime-error',
            stdout: '',
            stderr: runtimeStoppedMessage,
            diagnostics: [],
            tests: [],
            restartRequired: true,
        };
    }
    self.postMessage({...outcome, id: request.id, durationMs: Math.round(performance.now() - start)});
};
