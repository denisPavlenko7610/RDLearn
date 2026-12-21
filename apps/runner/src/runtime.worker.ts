import { WasmSharpModule } from '@wasmsharp/core';
import type { RunResult } from '@wasmsharp/core';

type ArithmeticTest = { name: string; left: number; right: number; expected: number };
type ConsoleOutputTest = { name: string; expectedStdout: string };
type RunnerTest = ArithmeticTest | ConsoleOutputTest;
type Request = { id: string; action: 'run' | 'check'; source: string; tests?: RunnerTest[] };
type Response = { id: string; status: string; stdout: string; stderr: string; diagnostics: { id: string; message: string; line: number; column: number; severity: string }[]; tests: { name: string; passed: boolean; expected: number | string; actual: number | string | null; error?: string }[]; durationMs: number };

const runtimeReady = WasmSharpModule.initializeAsync({ disableWebWorker: true });
void runtimeReady.then(
  () => self.postMessage({ type: 'startup-ready' }),
  () => self.postMessage({ type: 'startup-failure' }),
);

function getPosition(source: string, offset: number) {
  const lines = source.slice(0, offset).split('\n');
  return { line: lines.length, column: (lines.at(-1)?.length ?? 0) + 1 };
}

self.onmessage = async (event: MessageEvent<Request>) => {
  const request = event.data;
  const start = performance.now();
  const result: Response = { id: request.id, status: 'failed', stdout: '', stderr: '', diagnostics: [], tests: [], durationMs: 0 };
  try {
    const runtime = await runtimeReady;
    const tests = request.tests ?? [];
    const isConsoleProgram = tests.length > 0 && tests.every((test): test is ConsoleOutputTest => 'expectedStdout' in test);
    const harness = request.action === 'check' && !isConsoleProgram
      ? `using System;\nvar __cases = new (string Name, int A, int B, int Expected)[] { ${tests.filter((test): test is ArithmeticTest => 'left' in test).map((t) => `(${JSON.stringify(t.name)}, ${t.left}, ${t.right}, ${t.expected})`).join(', ')} };\nforeach (var __case in __cases) { try { var __actual = Solution.Add(__case.A, __case.B); Console.WriteLine($"{__case.Name}|{__actual}"); } catch (Exception __error) { Console.WriteLine($"{__case.Name}|EX:{__error.GetType().Name}:{__error.Message}"); } }\n`
      : isConsoleProgram ? 'using System;\n'
      : 'using System;\nConsole.WriteLine("Hello, World!");\ntry { Console.WriteLine($"RDL:RUN:OK:{Solution.Add(19, 23)}"); } catch (Exception __error) { Console.WriteLine($"RDL:RUN:EX:{__error.GetType().Name}:{__error.Message}"); }\n';
    const program = `${harness}${request.source}`;
    const compilation = await runtime.createCompilationAsync(program);
    const diagnostics = await compilation.getDiagnosticsAsync();
    const errors = diagnostics.filter((d) => d.severity === 'Error');
    if (errors.length) {
      result.status = 'compile-error';
      result.diagnostics = errors.map((d) => ({ ...getPosition(request.source, Math.max(0, d.location.start - harness.length)), id: d.id, message: d.message, severity: d.severity }));
    } else {
      const runResult: RunResult = await compilation.run();
      if (!runResult.success) {
        result.status = 'compile-error';
        result.diagnostics = runResult.diagnostics.map((d) => ({ ...getPosition(request.source, Math.max(0, d.location.start - harness.length)), id: d.id, message: d.message, severity: d.severity }));
      } else {
        const outputLines = runResult.stdOut.split(/\r?\n/);
        result.stderr = runResult.stdErr.slice(0, 4_096);
        if (request.action === 'check') {
          if (isConsoleProgram) {
            const normalizeNewlines = (value: string) => value.replace(/\r\n/g, '\n');
            result.stdout = runResult.stdOut.slice(0, 16_384);
            result.tests = tests.map((test) => ({
              name: test.name,
              passed: normalizeNewlines(runResult.stdOut) === normalizeNewlines((test as ConsoleOutputTest).expectedStdout),
              expected: (test as ConsoleOutputTest).expectedStdout,
              actual: runResult.stdOut.slice(0, 16_384),
            }));
          } else result.tests = tests.filter((test): test is ArithmeticTest => 'left' in test).map((test) => {
            const line = outputLines.find((entry) => entry.startsWith(`${test.name}|`));
            const exceptionPrefix = `${test.name}|EX:`;
            const error = line?.startsWith(exceptionPrefix) ? line.slice(exceptionPrefix.length) : undefined;
            const value = line && !error ? line.slice(test.name.length + 1) : undefined;
            const actual = value === undefined ? null : Number(value);
            return { name: test.name, passed: actual === test.expected && !error, expected: test.expected, actual, ...(error ? { error } : {}) };
          });
          result.status = result.tests.every((test) => test.passed) ? 'passed' : 'failed-tests';
        } else if (isConsoleProgram) {
          result.status = 'success';
          result.stdout = runResult.stdOut.slice(0, 16_384);
        } else {
          const failure = outputLines.find((line) => line.startsWith('RDL:RUN:EX:'));
          const success = outputLines.find((line) => line.startsWith('RDL:RUN:OK:'));
          if (failure) {
            result.status = 'runtime-error';
            result.stderr = failure.slice('RDL:RUN:EX:'.length);
          } else {
            result.status = 'success';
            const displayLines = outputLines.filter((line) => line.length > 0).map((line) => line.startsWith('RDL:RUN:OK:') ? line.slice('RDL:RUN:OK:'.length) : line);
            result.stdout = success ? `${displayLines.join('\n').slice(0, 16_384)}\n` : runResult.stdOut.slice(0, 16_384);
          }
        }
      }
    }
  } catch (error) {
    result.status = 'runtime-error';
    result.stderr = error instanceof Error ? `${error.name}: ${error.message}`.slice(0, 4_096) : String(error).slice(0, 4_096);
  }
  result.durationMs = Math.round(performance.now() - start);
  self.postMessage(result);
};
