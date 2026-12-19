namespace RDLearn.Runner.CSharp;

public sealed record RunnerRequest(
    string RequestId,
    string Source,
    IReadOnlyList<FunctionTest> Tests,
    int TimeoutMilliseconds = 30_000);

public sealed record FunctionTest(string Name, int Left, int Right, int Expected);

public sealed record RunnerTestResult(string Name, bool Passed, int Expected, int? Actual, string? Error);

public sealed record RunnerResult(
    string RequestId,
    string Status,
    string StandardOutput,
    string StandardError,
    IReadOnlyList<RunnerDiagnostic> Diagnostics,
    IReadOnlyList<RunnerTestResult> Tests,
    long DurationMilliseconds);

public sealed record RunnerDiagnostic(string Id, string Message, int Line, int Column, string Severity);

\n