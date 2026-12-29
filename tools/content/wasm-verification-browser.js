const parameters = new URLSearchParams(location.search);
const {exercises: cases, examples} = await (await fetch(parameters.get('cases'))).json();
const workerUrl = parameters.get('worker');
const status = document.querySelector('#status');
const worker = new Worker(workerUrl, {type: 'module'});
const results = [];
window.__rdlearnReport = {state: 'running', results};

function runRequest(id, action, source, tests, variant, stdin = '') {
    return new Promise((resolve, reject) => {
        const requestId = `cf-wasm-${id}-${variant}`;
        const timeout = setTimeout(() => reject(new Error(`WASM request timed out: ${id} ${variant}`)), 90_000);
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
        worker.addEventListener('error', onError, {once: true});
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
    const tests = exercise.tests.map(({id, expectedStdout, replace, requests}) => ({name: id, expectedStdout, replace, requests}));
    return runCheck(exercise.id, source, tests, variant);
}

async function verifyContent() {
    for (const exercise of cases) {
        const response = await runExercise(exercise, exercise.solution, 'reference');
        const test = response.tests?.find((candidate) => !candidate.passed) ?? response.tests?.[0];
        // Data lines stay as comments; without them the check would ask to restore them instead of judging the answer.
        // A line that is part of another one is not repeated: the check needs each of them exactly once.
        const inputs = [...new Set(exercise.tests.flatMap((item) => item.replace?.map(({from}) => from) ?? []))];
        const dataLines = inputs.filter((line) => !inputs.some((other) => other !== line && other.includes(line)));
        const wrongSource = dataLines.map((line) => `// ${line}\n`).join('') + `Console.WriteLine("INTENTIONALLY_WRONG_${exercise.id}");`;
        const negativeResponse = await runExercise(exercise, wrongSource, 'negative');
        const negativeTest = negativeResponse.tests?.[0];
        results.push({
            id: exercise.id,
            passed: response.status === 'passed' && response.tests.length === exercise.tests.length && test?.passed === true,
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
    const expectedStatus = {run: 'success', broken: 'compile-error', crash: 'runtime-error', snippet: 'success'};
    const exampleResults = [];
    for (const {name, mode, source, requests, expected} of examples) {
        const response = await runRequest(name, 'run', source, [], 'example', requests);
        exampleResults.push({
            name,
            mode,
            passed: response.status === expectedStatus[mode] && (mode !== 'run' || response.stdout === expected),
            status: response.status,
            stdout: response.stdout,
            stderr: response.stderr,
            diagnostics: response.diagnostics,
        });
    }
    window.__rdlearnReport.examples = exampleResults;
}

/** What the runner promises besides the content. */
async function verifyRunner() {
    const boundaryTests = [
        {name: 'int minimum', left: -2147483648, right: 0, expected: -2147483648},
        {name: 'int maximum', left: 2147483647, right: 0, expected: 2147483647},
        {name: 'opposite int bounds', left: -2147483648, right: 2147483647, expected: -1},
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
        [{name: 'stdin', expectedStdout: expectedStdinOutput}],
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
        first: {id: firstRepeatedRun.id, status: firstRepeatedRun.status, stdout: firstRepeatedRun.stdout},
        second: {id: secondRepeatedRun.id, status: secondRepeatedRun.status, stdout: secondRepeatedRun.stdout},
        passed: firstRepeatedRun.id !== secondRepeatedRun.id
            && [firstRepeatedRun, secondRepeatedRun].every((response) => response.status === 'success'
                && response.stdout === expectedRepeatedRunOutput
                && response.stderr === ''
                && response.diagnostics.length === 0),
    };
    const jsonResponse = await runRequest(
        'json',
        'run',
        'using System.Collections.Generic;\nusing System.Text.Json;\nstring json = JsonSerializer.Serialize(new List<Train> { new("Север", 7) });\nConsole.WriteLine(JsonSerializer.Deserialize<List<Train>>(json)[0]);\nrecord Train(string Name, int Track);',
        [],
        'json',
    );
    window.__rdlearnReport.json = {
        ...jsonResponse,
        passed: jsonResponse.status === 'success' && jsonResponse.stdout === 'Train { Name = Север, Track = 7 }\n',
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
    const crashCheckResponse = await runCheck(
        'crash-check',
        'Console.WriteLine("before"); throw new InvalidOperationException("boom");',
        [{name: 'output', expectedStdout: 'before\n'}],
        'crash-check',
    );
    const misspelledResponse = await runRequest('misspelled', 'run', 'Console.Writeline("A");', [], 'misspelled');
    window.__rdlearnReport.freeProgram = {
        crashCheck: crashCheckResponse,
        misspelled: misspelledResponse,
        program: freeProgramResponse,
        crash: crashResponse,
        passed: freeProgramResponse.status === 'success'
            && freeProgramResponse.stdout === 'Hello, RDLearn!\n1 + 2\n'
            && freeProgramResponse.stderr === 'note\n'
            && crashResponse.status === 'runtime-error'
            && crashResponse.stdout === 'before\n'
            && crashResponse.stderr.includes('boom')
            && crashCheckResponse.status === 'runtime-error'
            && misspelledResponse.diagnostics[0]?.message.startsWith("'Console' does not contain"),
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
        [{name: 'stdout', expectedStdout: 'stdout-channel\n'}],
        'stream-check',
    );
    window.__rdlearnReport.streamSeparation = {
        run: {status: streamResponse.status, stdout: streamResponse.stdout, stderr: streamResponse.stderr},
        check: {
            status: streamCheckResponse.status,
            stdout: streamCheckResponse.stdout,
            stderr: streamCheckResponse.stderr
        },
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
    const ownUsings = 'global using System;\r\nusing static System.Math;\r\nConsole.WriteLine(Abs(-7));';
    const usingResponse = await runCheck('own-usings', ownUsings, [{name: 'output', expectedStdout: '7\n'}], 'usings');
    const ownConsole = [
        'using System;',
        'Console.Print();',
        'static class Console { public static void Print() => System.Console.WriteLine("custom"); }',
    ].join('\n');
    const customResponse = await runRequest('own-console', 'run', ownConsole, [], 'custom-type');
    const aliasResponse = await runRequest(
        'own-console-alias', 'run', 'using Console = System.Console;\nConsole.WriteLine("alias");', [], 'custom-alias',
    );
    const invalidConsole = ownConsole.replace('Console.Print();', 'Console.Missing();');
    const invalidResponse = await runRequest('own-console-broken', 'run', invalidConsole, [], 'custom-diagnostic');
    const arithmeticResponse = await runCheck(
        'arithmetic-own-usings',
        'using System;\nusing static System.Math;\nstatic class Solution { public static int Add(int a, int b) => Abs(a) + b; }',
        [{name: 'abs', left: -3, right: 5, expected: 8}],
        'arithmetic-using',
    );
    window.__rdlearnReport.compilerImports = {
        usingResponse, customResponse, aliasResponse, invalidResponse, arithmeticResponse,
        passed: usingResponse.status === 'passed'
            && customResponse.status === 'success' && customResponse.stdout === 'custom\n'
            && aliasResponse.status === 'success' && aliasResponse.stdout === 'alias\n'
            && invalidResponse.status === 'compile-error'
            && invalidResponse.diagnostics.length === 1
            && invalidResponse.diagnostics.some(diagnostic =>
                diagnostic.id === 'CS0117' && diagnostic.line === 2 && diagnostic.column === 9)
            && arithmeticResponse.status === 'passed' && arithmeticResponse.tests[0]?.actual === 8,
    };
    const energyTests = [
        {name: 'output', expectedStdout: 'NORMAL\n'},
        {name: 'low', expectedStdout: 'ECO\n', replace: [{from: 'int energy = 60;', to: 'int energy = 10;'}]},
        {name: 'high', expectedStdout: 'BOOST\n', replace: [{from: 'int energy = 60;', to: 'int energy = 95;'}]},
    ];
    const energySource = 'int energy = 60;\nif (energy < 20) Console.WriteLine("ECO");\nelse if (energy >= 80) Console.WriteLine("BOOST");\nelse Console.WriteLine("NORMAL");';
    const checkEnergy = (variant, source, tests = energyTests) => runCheck('test-inputs', source, tests, variant);
    const solved = [];
    for (const count of [1, 2, 3]) solved.push(await checkEnergy('solved-' + count, energySource, energyTests.slice(0, count)));
    const constant = await checkEnergy('constant', 'int energy = 60;\nConsole.WriteLine("NORMAL");');
    const changed = await checkEnergy('changed', energySource.replace('60', '61'));
    const broken = await checkEnergy('broken', 'int energy = 60;\nConsole.WriteLine(mode);');
    const crashing = await checkEnergy('crashing', 'int energy = 60;\nint[] modes = new int[energy - 20];\nConsole.WriteLine("NORMAL");');
    window.__rdlearnReport.testInputs = {
        durationsMs: solved.map((response) => response.durationMs),
        constant, changed, broken, crashing,
        passed: solved.every((response, index) => response.status === 'passed' && response.tests.length === index + 1 && response.stdout === 'NORMAL\n')
            && constant.status === 'failed-tests'
            && constant.tests.length === 2
            && constant.tests[1].input === 'int energy = 10;'
            && constant.tests[1].actual === 'NORMAL\n'
            && changed.status === 'input-changed'
            && changed.changedInput === 'int energy = 60;'
            && broken.status === 'compile-error'
            && broken.diagnostics[0]?.line === 2
            && broken.tests.length === 0
            && crashing.status === 'runtime-error'
            && crashing.tests[1]?.input === 'int energy = 10;',
    };
    const replayExercise = cases.find(({id}) => id === 'cs-ex-045');
    const seedResponse = await runRequest(
        'cf2312-frequency-seed',
        'run',
        'Console.WriteLine(new Random(2312).Next(1, 11));',
        [],
        'target',
    );
    const target = Number(seedResponse.stdout.trim());
    const replaySource = replayExercise.solution;
    const gameOutput = 'Настраиваем сигнал Дельты. Частота от 1 до 10.\nПриёмник готов к поиску.\n';
    const replayInputs = [];
    const replayDurationsMs = [];
    const replayResponses = [];
    for (let index = 0; index < 5; index++) {
        replayInputs.push('0');
        const startedAt = performance.now();
        const response = await runRequest(
            'cf2312-frequency-replay',
            'run',
            replaySource,
            [],
            `answer-${index + 1}`,
            replayInputs.join('\n'),
        );
        replayDurationsMs.push(Number((performance.now() - startedAt).toFixed(1)));
        replayResponses.push(response);
    }
    const lowerInputs = [...replayInputs, String(target + 1)];
    const startedAt = performance.now();
    const lowerResponse = await runRequest(
        'cf2312-frequency-replay',
        'run',
        replaySource,
        [],
        'lower-answer',
        lowerInputs.join('\n'),
    );
    replayDurationsMs.push(Number((performance.now() - startedAt).toFixed(1)));
    const winningStartedAt = performance.now();
    const winningResponse = await runRequest(
        'cf2312-frequency-replay',
        'run',
        replaySource,
        [],
        'winning-answer',
        [...lowerInputs, String(target)].join('\n'),
    );
    replayDurationsMs.push(Number((performance.now() - winningStartedAt).toFixed(1)));
    const allReplayResponses = [...replayResponses, lowerResponse, winningResponse];
    window.__rdlearnReport.replayPrototype = {
        answerCount: allReplayResponses.length,
        durationsMs: replayDurationsMs,
        maxDurationMs: Math.max(...replayDurationsMs),
        outputs: allReplayResponses.map((response) => response.stdout),
        passed: seedResponse.status === 'success'
            && Number.isInteger(target)
            && target >= 1 && target <= 10
            && replayResponses.every((response, index) =>
            response.status === 'success'
            && response.stdout === gameOutput + 'Выше.\n'.repeat(index + 1))
            && lowerResponse.status === 'success'
            && lowerResponse.stdout === gameOutput + 'Выше.\n'.repeat(5) + 'Ниже.\n'
            && winningResponse.status === 'success'
            && winningResponse.stdout === gameOutput + 'Выше.\n'.repeat(5) + 'Ниже.\nСигнал Дельты пойман.\n',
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
}

try {
    await verifyContent();
    if (!parameters.has('contentOnly')) await verifyRunner();
    window.__rdlearnReport.state = 'complete';
    status.textContent = `Complete: ${results.filter((result) => result.passed).length} / ${results.length}`;
} catch (error) {
    window.__rdlearnReport.state = 'error';
    window.__rdlearnReport.error = error instanceof Error ? error.stack : String(error);
    status.textContent = 'WASM verification failed';
} finally {
    worker.terminate();
}