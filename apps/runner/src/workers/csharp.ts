// Compiles and runs C#; the workers of C# and ASP.NET Core differ only in the edition of .NET they load.
import {loadDotnet, type RunResult} from './dotnet-runtime';
import {findOwnErrors} from './own-errors';
import {capOutput, maxProducedLength, maxProducedLines, maxStderrLength, maxStdoutLength} from './output-cap';
import {checkOutput, serve, type Execution, type Outcome, type Request} from './check';
import type {ArithmeticTest, ConsoleOutputTest} from '../../../../packages/runner-protocol/protocol.ts';
import {encodeStdinLine, splitStdinLines} from './stdin';

const runtimeStoppedMessage =
    'Программа остановила среду C#, поэтому среда запускается заново. ' +
    'Частая причина: метод или свойство без конца вызывает само себя.';

export interface Edition {
    /** Where the files of .NET are. */
    url: string;
    /** What the learner may use without a line of `using`, on one line. */
    imports: string;
    /** The program is a server: `stdin` holds the requests to it. */
    web?: boolean;
    /** Prepares what this program needs besides .NET itself, for example a database. */
    prepare?: (source: string, runtime: Awaited<ReturnType<typeof loadDotnet>>) => Promise<void>;
}

let runtimeReady: ReturnType<typeof loadDotnet>;
let edition: Edition;

/** Learners write Console; the alias and other types behind it are ours. */
function hideInternalNames(message: string): string {
    return message.replaceAll('__RDLearn', '');
}

function getPosition(source: string, offset: number) {
    const lines = source.slice(0, Math.max(0, offset)).split(/\r\n|[\r\n]/);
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
    // Output without a line break travels as records, so a marker always starts a line.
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
): { stdout: string; stderr: string } {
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

async function execute(source: string, input: string, harness = ''): Promise<Execution> {
    const runtime = await runtimeReady;
    await edition.prepare?.(source, runtime);
    const stdoutMarker = `__RDLEARN_STDOUT_${crypto.randomUUID()}__:`;
    const stderrMarker = `__RDLEARN_STDERR_${crypto.randomUUID()}__:`;
    const defaultImport = edition.imports + '\n';
    const [stdin, requests] = edition.web ? ['', input] : [input, ''];
    let prefix = defaultImport + 'global using Console = __RDLearnConsole;\n';
    const suffix = '\n' + harness + createConsoleCompatibilitySource(stdin, stdoutMarker, stderrMarker);
    let compilation = await runtime.createCompilationAsync(prefix + source + suffix);
    let errors = (await compilation.getDiagnosticsAsync()).filter((d) => d.severity === 'Error');
    // Let Roslyn resolve a learner's Console type or alias using the normal C# rules.
    if (errors.some(d => (d.id === 'CS0576' || d.id === 'CS1537') && d.message.includes("'Console'"))) {
        prefix = defaultImport;
        compilation = await runtime.createCompilationAsync(prefix + source + suffix);
        errors = (await compilation.getDiagnosticsAsync()).filter((d) => d.severity === 'Error');
    }
    const compileError = (diagnostics: RunResult['diagnostics'], offset = prefix.length): Execution => ({
        outcome: 'compile-error',
        stdout: '',
        fullStdout: '',
        stderr: '',
        diagnostics: diagnostics.map((d) => ({
            ...getPosition(source, d.location.start - offset),
            id: d.id,
            message: hideInternalNames(d.message),
            severity: d.severity,
        })),
    });

    if (errors.length) {
        const own = await findOwnErrors(errors, source, prefix.length, async () => {
            const alone = await runtime.createCompilationAsync(defaultImport + source);
            const found = (await alone.getDiagnosticsAsync()).filter((d) => d.severity === 'Error');
            return {errors: found, offset: defaultImport.length};
        });
        return compileError(own.errors, own.offset);
    }
    const runResult: RunResult = await compilation.run(requests);
    if (!runResult.success) return compileError(runResult.diagnostics);

    if (import.meta.env.DEV && runResult.stdErr) {
        console.error('[RDLearn C# WASM raw stderr]', runResult.stdErr);
    }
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

async function run(source: string, stdin: string): Promise<Outcome> {
    const {outcome, stdout, stderr, diagnostics} = await execute(source, stdin);
    return {status: outcome === 'completed' ? 'success' : outcome, stdout, stderr, diagnostics, tests: []};
}

async function checkArithmetic(source: string, stdin: string, tests: ArithmeticTest[]): Promise<Outcome> {
    const cases = tests.map((t) => `(${JSON.stringify(t.name)}, ${t.left}, ${t.right})`).join(', ');
    const harness = `
internal static class __RDLearnArithmeticCheck
{
    private static void Main(string[] args)
    {
        var cases = new (string Name, int A, int B)[] { ${cases} };
        foreach (var test in cases)
        {
            try
            {
                var actual = Solution.Add(test.A, test.B);
                __RDLearnConsole.WriteLine($"{test.Name}|{actual}");
            }
            catch (global::System.Exception error)
            {
                __RDLearnConsole.WriteLine($"{test.Name}|EX:{error.GetType().Name}:{error.Message}");
            }
        }
    }
}
`;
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
    if (tests.length > 0 && outputTests.length === tests.length) {
        return checkOutput(source, outputTests, (code, test) => execute(code, test.requests ?? stdin));
    }
    return checkArithmetic(source, stdin, tests.filter((test): test is ArithmeticTest => 'left' in test));
}

/** Makes the current worker run C# with this edition of .NET. */
export function serveCSharp(wanted: Edition) {
    edition = wanted;
    runtimeReady = loadDotnet(edition.url);
    void runtimeReady.then(
        () => self.postMessage({type: 'startup-ready'}),
        () => self.postMessage({type: 'startup-failure'}),
    );
    serve(handle, 'C# runtime stopped', runtimeStoppedMessage);
}
