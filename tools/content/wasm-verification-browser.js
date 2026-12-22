const cases = await (await fetch('/wasm-verification-cases.json')).json();
const workerUrl = new URLSearchParams(location.search).get('worker');
const status = document.querySelector('#status');
const worker = new Worker(workerUrl, { type: 'module' });
const results = [];
window.__rdlearnReport = { state: 'running', results };

function runRequest(id, action, source, tests, variant, stdin = '') {
  return new Promise((resolve, reject) => {
    const requestId = `cf-wasm-${id}-${variant}`;
    const timeout = setTimeout(() => reject(new Error(`WASM request timed out: ${id}`)), 90_000);
    const onError = (event) => {
      clearTimeout(timeout);
      reject(new Error(`Runner worker failed: ${event.message || 'unknown worker error'}`));
    };
    const onMessage = (event) => {
      if (event.data?.id !== requestId) return;
      clearTimeout(timeout);
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
      resolve(event.data);
    };
    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError, { once: true });
    worker.postMessage({
      id: requestId,
      action,
      source,
      stdin,
      tests,
    });
  });
}

function runCheck(id, source, tests, variant, stdin = '') {
  return runRequest(id, 'check', source, tests, variant, stdin);
}

function runExercise(exercise, source, variant) {
  return runCheck(exercise.id, source, [{ name: 'output', expectedStdout: exercise.tests[0].expectedStdout }], variant);
}

try {
  for (const exercise of cases) {
    const response = await runExercise(exercise, exercise.solution, 'reference');
    const test = response.tests?.[0];
    const wrongSource = `Console.WriteLine("INTENTIONALLY_WRONG_${exercise.id}");`;
    const negativeResponse = await runExercise(exercise, wrongSource, 'negative');
    const negativeTest = negativeResponse.tests?.[0];
    results.push({
      id: exercise.id,
      passed: response.status === 'passed' && test?.passed === true,
      expected: test?.expected ?? exercise.tests[0].expectedStdout,
      actual: test?.actual ?? response.stdout,
      status: response.status,
      negativeRejected: negativeResponse.status === 'failed-tests' && negativeTest?.passed === false,
      negativeStatus: negativeResponse.status,
      negativeActual: negativeTest?.actual ?? negativeResponse.stdout,
      stderr: response.stderr,
      diagnostics: response.diagnostics,
    });
    window.__rdlearnReport.results = results;
    status.textContent = `Verified ${results.length} / ${cases.length}`;
  }
  const boundaryTests = [
    { name: 'int minimum', left: -2147483648, right: 0, expected: -2147483648 },
    { name: 'int maximum', left: 2147483647, right: 0, expected: 2147483647 },
    { name: 'opposite int bounds', left: -2147483648, right: 2147483647, expected: -1 },
  ];
  const boundaryResponse = await runCheck(
    'add-int-boundaries',
    'public static class Solution { public static int Add(int left, int right) => left + right; }',
    boundaryTests,
    'boundary',
  );
  window.__rdlearnReport.boundaries = {
    status: boundaryResponse.status,
    tests: boundaryResponse.tests,
    passed: boundaryResponse.status === 'passed' && boundaryResponse.tests.length === boundaryTests.length && boundaryResponse.tests.every((test) => test.passed),
  };
  const expectedStdinOutput = 'first\n\nlast\n';
  const stdinResponse = await runCheck(
    'stdin-lines',
    'Console.WriteLine(Console.ReadLine()); Console.WriteLine(Console.ReadLine()); Console.WriteLine(Console.ReadLine());',
    [{ name: 'stdin', expectedStdout: expectedStdinOutput }],
    'stdin',
    'first\r\n\r\nlast\r\n',
  );
  window.__rdlearnReport.stdin = {
    status: stdinResponse.status,
    stdout: stdinResponse.stdout,
    stderr: stdinResponse.stderr,
    diagnostics: stdinResponse.diagnostics,
    tests: stdinResponse.tests,
    passed: stdinResponse.status === 'passed' && stdinResponse.tests?.length === 1 && stdinResponse.tests[0].passed,
  };
  const repeatedRunSource = 'Counter.Count++; Console.WriteLine(Counter.Count); static class Counter { public static int Count; }';
  const firstRepeatedRun = await runRequest('repeat-run-first', 'run', repeatedRunSource, [], 'first');
  const secondRepeatedRun = await runRequest('repeat-run-second', 'run', repeatedRunSource, [], 'second');
  const expectedRepeatedRunOutput = '1\n';
  window.__rdlearnReport.repeatedRun = {
    first: { id: firstRepeatedRun.id, status: firstRepeatedRun.status, stdout: firstRepeatedRun.stdout },
    second: { id: secondRepeatedRun.id, status: secondRepeatedRun.status, stdout: secondRepeatedRun.stdout },
    passed: firstRepeatedRun.id !== secondRepeatedRun.id
      && [firstRepeatedRun, secondRepeatedRun].every((response) => response.status === 'success'
        && response.stdout === expectedRepeatedRunOutput
        && response.stderr === ''
        && response.diagnostics.length === 0),
  };
  const freeProgramResponse = await runRequest(
    'free-program',
    'run',
    'string name = "RDLearn";\nConsole.Write("Hello, ");\nConsole.Error.WriteLine("note");\nConsole.WriteLine($"{name}!");\nConsole.WriteLine("{0} + {1}", 1, 2);',
    [],
    'free-program',
  );
  const crashResponse = await runRequest(
    'crash',
    'run',
    'Console.WriteLine("before"); throw new InvalidOperationException("boom");',
    [],
    'crash',
  );
  window.__rdlearnReport.freeProgram = {
    program: freeProgramResponse,
    crash: crashResponse,
    passed: freeProgramResponse.status === 'success'
      && freeProgramResponse.stdout === 'Hello, RDLearn!\n1 + 2\n'
      && freeProgramResponse.stderr === 'note\n'
      && crashResponse.status === 'runtime-error'
      && crashResponse.stdout === 'before\n'
      && crashResponse.stderr.includes('boom'),
  };
  const outputCapResponse = await runRequest(
    'output-cap',
    'run',
    "Console.WriteLine(new string('x', 20000));",
    [],
    'output-cap',
  );
  const stderrCapResponse = await runRequest(
    'stderr-cap',
    'run',
    "throw new Exception(new string('e', 6000));",
    [],
    'stderr-cap',
  );
  const streamSource =
    'Console.WriteLine("stdout-channel"); Console.Error.WriteLine("stderr-channel");';
  const streamResponse = await runRequest(
    'stream-separation',
    'run',
    streamSource,
    [],
    'stream-separation',
  );
  const streamCheckResponse = await runCheck(
    'stream-separation-check',
    streamSource,
    [{ name: 'stdout', expectedStdout: 'stdout-channel\n' }],
    'stream-check',
  );
  window.__rdlearnReport.streamSeparation = {
    run: {status: streamResponse.status, stdout: streamResponse.stdout, stderr: streamResponse.stderr},
    check: {status: streamCheckResponse.status, stdout: streamCheckResponse.stdout, stderr: streamCheckResponse.stderr},
    diagnostics: [...streamResponse.diagnostics, ...streamCheckResponse.diagnostics],
    passed: streamResponse.status === 'success'
      && streamResponse.stdout === 'stdout-channel\n'
      && streamResponse.stderr === 'stderr-channel\n'
      && streamCheckResponse.status === 'passed'
      && streamCheckResponse.stdout === 'stdout-channel\n'
      && streamCheckResponse.stderr === 'stderr-channel\n'
      && streamResponse.diagnostics.length === 0
      && streamCheckResponse.diagnostics.length === 0,
  };
  const diagnosticSource = 'int left = 1;\n\nConsole.WriteLine(left + missingValue);';
  const diagnosticResponse = await runRequest('compile-diagnostic-position', 'run', diagnosticSource, [], 'diagnostic');
  const diagnosticLine = diagnosticSource.split('\n')[2];
  const diagnosticColumn = diagnosticLine.indexOf('missingValue') + 1;
  window.__rdlearnReport.diagnosticPosition = {
    status: diagnosticResponse.status,
    diagnostics: diagnosticResponse.diagnostics,
    expected: {line: 3, column: diagnosticColumn},
    passed: diagnosticResponse.status === 'compile-error'
      && diagnosticResponse.diagnostics.some(diagnostic => diagnostic.id === 'CS0103'
        && diagnostic.line === 3
        && diagnostic.column === diagnosticColumn),
  };
  window.__rdlearnReport.outputCap = {
    status: outputCapResponse.status,
    stdoutLength: outputCapResponse.stdout.length,
    stderrStatus: stderrCapResponse.status,
    stderrLength: stderrCapResponse.stderr.length,
    diagnostics: outputCapResponse.diagnostics,
    passed: outputCapResponse.status === 'success'
      && outputCapResponse.stdout.length <= 16384
      && outputCapResponse.stdout.includes('[output truncated]')
      && stderrCapResponse.status === 'runtime-error'
      && stderrCapResponse.stderr.length <= 4096
      && stderrCapResponse.stderr.endsWith('[output truncated]'),
  };
  window.__rdlearnReport.state = 'complete';
  status.textContent = `Complete: ${results.filter((result) => result.passed).length} / ${results.length}`;
} catch (error) {
  window.__rdlearnReport.state = 'error';
  window.__rdlearnReport.error = error instanceof Error ? error.stack : String(error);
  status.textContent = 'WASM verification failed';
} finally {
  worker.terminate();
}
