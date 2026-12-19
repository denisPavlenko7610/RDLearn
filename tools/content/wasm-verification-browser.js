const cases = await (await fetch('/wasm-verification-cases.json')).json();
const workerUrl = new URLSearchParams(location.search).get('worker');
const status = document.querySelector('#status');
const worker = new Worker(workerUrl, { type: 'module' });
const results = [];
window.__rdlearnReport = { state: 'running', results };

function runCheck(id, source, tests, variant) {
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
      action: 'check',
      source,
      tests,
    });
  });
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
  window.__rdlearnReport.state = 'complete';
  status.textContent = `Complete: ${results.filter((result) => result.passed).length} / ${results.length}`;
} catch (error) {
  window.__rdlearnReport.state = 'error';
  window.__rdlearnReport.error = error instanceof Error ? error.stack : String(error);
  status.textContent = 'WASM verification failed';
} finally {
  worker.terminate();
}
