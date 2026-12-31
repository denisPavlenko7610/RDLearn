import {aspnetCourseDirectories, csharpCourseDirectories, dotnetLanguages} from './courses.ts';
import {spawn} from 'node:child_process';
import {copyFile, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from '@playwright/test';
import {readExamples} from './lesson-blocks.mjs';
import {readSnippets, snippetProgram} from './snippets.ts';

const root = process.cwd();
const runnerRoot = path.join(root, 'apps', 'runner');
const distRoot = path.join(runnerRoot, 'dist');
const pagePath = path.join(distRoot, 'wasm-verification.html');
const browserScriptPath = path.join(distRoot, 'wasm-verification-browser.js');
const casesPath = path.join(distRoot, 'wasm-verification-cases.json');
const webCasesPath = path.join(distRoot, 'wasm-verification-web-cases.json');
const contentRoot = path.join(root, 'content', 'courses', 'csharp', 'basic');
const isWindows = process.platform === 'win32';
const browserName = isWindows ? 'Microsoft Edge' : 'Chromium';
const launchOptions = process.env.RDLEARN_EDGE_PATH
    ? {executablePath: process.env.RDLEARN_EDGE_PATH}
    : isWindows ? {channel: 'msedge'} : {};
let previewProcess;
let browser;
let previewOutput = '';

async function getFreePort() {
    const server = http.createServer();
    await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
    const port = server.address().port;
    await new Promise((resolve) => server.close(resolve));
    return port;
}

async function collectExercises(directories) {
    const exercises = [];
    for (const directory of directories) await collect(path.join(root, 'content', 'courses', directory), exercises);
    return exercises.sort((left, right) => left.id.localeCompare(right.id, 'en'));
}

async function collect(directory, exercises) {
    for (const entry of await readdir(directory, {withFileTypes: true})) {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) await collect(file, exercises);
        else if (entry.isFile() && /-ex-\d+\.json$/.test(entry.name) && entry.name.endsWith('.json')) {
            const exercise = JSON.parse(await readFile(file, 'utf8'));
            if (dotnetLanguages.includes(exercise.language)) exercises.push(exercise);
        }
    }
}

async function collectLessonExamples(directories) {
    const examples = [];
    for (const directory of directories) {
        const courseRoot = path.join(root, 'content', 'courses', directory);
        for (const lesson of (await readdir(courseRoot)).filter((name) => name.includes('-lesson-')).sort()) {
            const markdown = await readFile(path.join(courseRoot, lesson, 'lesson.md'), 'utf8');
            readExamples(markdown).filter(({language}) => dotnetLanguages.includes(language)).forEach((example, index) => examples.push({
                ...example,
                name: lesson + '-' + (index + 1)
            }));
        }
    }
    return examples;
}

async function waitForHttp(url, child, name, getOutput) {
    const started = Date.now();
    while (Date.now() - started < 30_000) {
        if (child.exitCode !== null && child.exitCode !== 0) throw new Error(name + ' exited: ' + child.exitCode + '\n' + getOutput());
        try {
            const response = await fetch(url);
            if (response.ok) return;
        } catch { /* wait for listener */
        }
        await new Promise((resolve) => setTimeout(resolve, 250));
    }
    throw new Error('Timed out waiting for ' + name + '\n' + getOutput());
}

try {
    const dotnetReport = await readFile(path.join(root, 'Docs', 'CF-202_DOTNET_REPORT.md'), 'utf8');
    const consoleExercises = await collectExercises(csharpCourseDirectories);
    const webExercises = await collectExercises(aspnetCourseDirectories);
    const exercises = [...consoleExercises, ...webExercises];
    if (exercises.length === 0) throw new Error('No C# exercises found.');
    const webExamples = await collectLessonExamples(aspnetCourseDirectories);
    const lessonExamples = await collectLessonExamples(csharpCourseDirectories);
    const snippets = readSnippets(pathToFileURL(contentRoot + path.sep));
    const consoleExamples = [
        ...lessonExamples.filter((example) => example.mode !== 'endless'),
        ...snippets.map((snippet) => ({name: snippet.id, mode: 'snippet', source: snippetProgram(snippet)})),
    ];
    const examples = [...consoleExamples, ...webExamples];
    for (const exercise of exercises) {
        if (!['ConsoleOutput', 'VisualSimulation'].includes(exercise.kind)) {
            throw new Error('Unsupported contract in ' + exercise.id + '.');
        }
        exercise.tests.forEach((test, index) => {
            const id = index === 0 ? exercise.id : exercise.id + '/' + test.id;
            if (!dotnetReport.includes('| ' + id + ' | PASS |')) throw new Error('Missing passing .NET result for ' + id + '; run npm run content:verify-dotnet first.');
        });
    }

    const workerFiles = await readdir(path.join(distRoot, 'assets'));
    const findWorker = (name) => {
        const asset = workerFiles.find((file) => file.startsWith(name + '.worker-') && file.endsWith('.js'));
        if (!asset) throw new Error('Production runner has no ' + name + ' worker; build the runner first.');
        return encodeURIComponent('/assets/' + asset);
    };
    const previewPort = await getFreePort();
    await copyFile(path.join(root, 'tools', 'content', 'wasm-verification.html'), pagePath);
    await copyFile(path.join(root, 'tools', 'content', 'wasm-verification-browser.js'), browserScriptPath);
    const writeCases = (file, cases) => writeFile(file, JSON.stringify(cases).replaceAll('<', '\\u003c'), 'utf8');
    await writeCases(casesPath, {exercises: consoleExercises, examples: consoleExamples});
    await writeCases(webCasesPath, {exercises: webExercises, examples: webExamples});

    const viteEntry = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
    previewProcess = spawn(process.execPath, [viteEntry, 'preview', '--host', '127.0.0.1', '--port', String(previewPort), '--strictPort'], {
        cwd: runnerRoot, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    });
    previewProcess.stdout.setEncoding('utf8').on('data', (chunk) => {
        previewOutput += chunk;
    });
    previewProcess.stderr.setEncoding('utf8').on('data', (chunk) => {
        previewOutput += chunk;
    });
    const pageUrl = 'http://127.0.0.1:' + previewPort + '/wasm-verification.html';
    await waitForHttp(pageUrl, previewProcess, 'Vite preview', () => previewOutput.slice(-2_000));

    browser = await chromium.launch(launchOptions);
    const verify = async (query) => {
        const page = await browser.newPage();
        await page.goto(pageUrl + '?' + query);
        await page.waitForFunction(() => ['complete', 'error'].includes(window.__rdlearnReport?.state), undefined, {
            timeout: 900_000,
            polling: 500
        });
        const found = await page.evaluate(() => window.__rdlearnReport);
        if (found.state === 'error') throw new Error(found.error);
        return found;
    };
    const [report, webReport] = await Promise.all([
        verify('cases=/wasm-verification-cases.json&worker=' + findWorker('runtime')),
        verify('cases=/wasm-verification-web-cases.json&contentOnly&worker=' + findWorker('aspnet')),
    ]);
    const {
        results,
        examples: exampleReport,
        boundaries: boundaryReport,
        stdin: stdinReport,
        replayPrototype: replayPrototypeReport,
        repeatedRun: repeatedRunReport,
        outputCap: outputCapReport,
        streamSeparation: streamSeparationReport,
        freeProgram: freeProgramReport,
        diagnosticPosition: diagnosticPositionReport,
        compilerImports: compilerImportsReport,
        testInputs: testInputsReport,
    } = {
        ...report,
        results: [...report.results, ...webReport.results],
        examples: [...report.examples, ...webReport.examples],
    };

    const positiveFailures = results.filter((result) => !result.passed);
    const negativeFailures = results.filter((result) => !result.negativeRejected);
    const boundariesPassed = boundaryReport?.passed === true;
    const stdinPassed = stdinReport?.passed === true;
    const replayPrototypePassed = replayPrototypeReport?.passed === true;
    const repeatedRunPassed = repeatedRunReport?.passed === true;
    const outputCapPassed = outputCapReport?.passed === true;
    const streamSeparationPassed = streamSeparationReport?.passed === true;
    const freeProgramPassed = freeProgramReport?.passed === true;
    const diagnosticPositionPassed = diagnosticPositionReport?.passed === true;
    const compilerImportsPassed = compilerImportsReport?.passed === true;
    for (const result of results) {
        const positive = result.passed ? 'reference PASS' : 'reference FAIL';
        const negative = result.negativeRejected ? 'negative REJECTED' : 'negative ACCEPTED';
        if (result.passed && result.negativeRejected) console.log('PASS ' + result.id + ' — ' + positive + ', ' + negative);
        else console.error('FAIL ' + result.id + ' — ' + positive + ', ' + negative + '; wrong status: ' + result.negativeStatus);
    }
    console.log('CF-203: ' + (results.length - positiveFailures.length) + '/' + exercises.length + ' WASM reference solutions passed.');
    console.log('CF-204: ' + (results.length - negativeFailures.length) + '/' + exercises.length + ' intentionally wrong solutions rejected.');
    const exampleFailures = exampleReport.filter((example) => !example.passed);
    for (const example of exampleFailures) console.error('FAIL ' + example.name + ' (' + example.mode + ') — ' + JSON.stringify(example));
    const failedSnippets = exampleFailures.filter((example) => example.mode === 'snippet').length;
    const lessonTotal = examples.length - snippets.length;
    console.log('CF-2333: ' + (lessonTotal - exampleFailures.length + failedSnippets) + '/' + lessonTotal + ' lesson examples behave as shown; ' + (lessonExamples.length + webExamples.length - lessonTotal) + ' endless skipped.');
    console.log('CF-2360: ' + (snippets.length - failedSnippets) + '/' + snippets.length + ' code blocks compile and run.');
    console.log('CF-205: ' + (boundaryReport?.tests?.filter((test) => test.passed).length ?? 0) + '/' + (boundaryReport?.tests?.length ?? 0) + ' integer boundary tests passed.');
    console.log('CF-079: ' + (stdinPassed ? 'PASS' : 'FAIL') + ' — ' + JSON.stringify(stdinReport ?? null));
    console.log('CF-2312 prototype: ' + (replayPrototypePassed ? 'PASS' : 'FAIL') + ' — ' + replayPrototypeReport?.answerCount + ' cumulative-input replays; per-answer wall time ' + replayPrototypeReport?.durationsMs?.join(' / ') + ' ms; max ' + replayPrototypeReport?.maxDurationMs + ' ms; under 2000 ms: ' + (replayPrototypeReport?.maxDurationMs < 2000) + '.');
    if (!replayPrototypePassed) console.error('CF-2312 prototype diagnostics: ' + JSON.stringify(replayPrototypeReport ?? null));
    console.log('CF-095: ' + (repeatedRunPassed ? 'PASS' : 'FAIL') + ' — repeated runs in one Worker reset static state.');
    if (!repeatedRunPassed) console.error('CF-095 diagnostics: ' + JSON.stringify(repeatedRunReport ?? null));
    console.log('CF-086: ' + (outputCapPassed ? 'PASS' : 'FAIL') + ' — status ' + (outputCapReport?.status ?? 'n/a') + ', stdout ' + (outputCapReport?.stdoutLength ?? 'n/a') + '/16384 chars, stderr ' + (outputCapReport?.stderrLength ?? 'n/a') + '/4096 chars.');
    if (!outputCapPassed) console.error('CF-086 diagnostics: ' + JSON.stringify(outputCapReport?.diagnostics ?? []));
    console.log('CF-080: ' + (streamSeparationPassed ? 'PASS' : 'FAIL') + ' — Run and Check preserve separate stdout/stderr channels.');
    if (!streamSeparationPassed) console.error('CF-080 diagnostics: ' + JSON.stringify(streamSeparationReport ?? null));
    console.log('CF-081: ' + (diagnosticPositionPassed ? 'PASS' : 'FAIL') + ' — compile diagnostics point to their source line and column.');
    if (!diagnosticPositionPassed) console.error('CF-081 diagnostics: ' + JSON.stringify(diagnosticPositionReport ?? null));
    console.log('CF-2236: ' + (compilerImportsPassed ? 'PASS' : 'FAIL') + ' — learner imports, Console names and diagnostic positions.');
    if (!compilerImportsPassed) console.error('CF-2236 diagnostics: ' + JSON.stringify(compilerImportsReport ?? null));
    console.log('CF-2220: ' + (freeProgramPassed ? 'PASS' : 'FAIL') + ' — free program runs without tests and an unhandled exception is a runtime error.');
    if (!freeProgramPassed) console.error('CF-2220 diagnostics: ' + JSON.stringify(freeProgramReport ?? null));
    const jsonPassed = report.json?.passed === true;
    console.log('CF-3499: ' + (jsonPassed ? 'PASS' : 'FAIL') + ' — JsonSerializer writes and reads a list of records.');
    if (!jsonPassed) console.error('CF-3499 diagnostics: ' + JSON.stringify(report.json ?? null));
    const testInputsPassed = testInputsReport?.passed === true;
    console.log('CF-2231: ' + (testInputsPassed ? 'PASS' : 'FAIL') + ' — every data set runs separately; check time for one, two and three sets: ' + testInputsReport?.durationsMs?.join(' / ') + ' ms.');
    if (!testInputsPassed) console.error('CF-2231 diagnostics: ' + JSON.stringify(testInputsReport ?? null));
    const tick = String.fromCharCode(96);
    const escapeCell = (value) => String(value ?? '').replaceAll(tick, '\\' + tick).replaceAll('|', '\\|').replaceAll('\n', '\\n');
    const wasmReport = [
        '# CF-203 — C# эталоны в браузерном WASM runner',
        '',
        'Проверено: ' + new Date().toISOString() + '. ' + browserName + ' headless загрузил production preview runner; задания отправлены в собранный runtime Worker через контракт Check. stdout сравнивался с эталоном CF-202 (.NET 11); нормализованы только CRLF/LF.',
        '',
        '| ID | Результат | Статус runner | Ожидалось | Получено |',
        '|---|---|---|---|---|',
        ...results.map((result) => '| ' + result.id + ' | ' + (result.passed ? 'PASS' : 'FAIL') + ' | ' + result.status + ' | ' + tick + escapeCell(result.expected) + tick + ' | ' + tick + escapeCell(result.actual) + tick + ' |'),
        '',
        'Итог: **' + (results.length - positiveFailures.length) + '/' + exercises.length + '**.',
        '',
        'Повторить: `npm run content:verify-wasm` (нужны отчёт CF-202 и браузер: Microsoft Edge на Windows, Chromium из Playwright на других системах).',
    ].join('\n');
    const negativeReport = [
        '# CF-204 — Отклонение неверных решений',
        '',
        'Проверено: ' + new Date().toISOString() + '. Для каждого задания отправлен C# вариант, печатающий уникальную строку `INTENTIONALLY_WRONG_<ID>`. Ожидаемый вывод задания при этом не менялся; production runner обязан вернуть `failed-tests`.',
        '',
        '| ID | Результат | Статус runner | Ожидалось | Неверный вывод |',
        '|---|---|---|---|---|',
        ...results.map((result) => '| ' + result.id + ' | ' + (result.negativeRejected ? 'REJECTED' : 'ACCEPTED') + ' | ' + result.negativeStatus + ' | ' + tick + escapeCell(result.expected) + tick + ' | ' + tick + escapeCell(result.negativeActual) + tick + ' |'),
        '',
        'Итог: **' + (results.length - negativeFailures.length) + '/' + exercises.length + '** неверных вариантов отклонено.',
        '',
        'Повторить: `npm run content:verify-wasm`.',
    ].join('\n');
    if (process.env.RDLEARN_SKIP_WASM_REPORTS !== '1') {
        await writeFile(path.join(root, 'Docs', 'CF-203_WASM_REPORT.md'), wasmReport, 'utf8');
        await writeFile(path.join(root, 'Docs', 'CF-204_NEGATIVE_REPORT.md'), negativeReport, 'utf8');
    }
    const boundaryMarkdown = [
        '# CF-205 — Граничные тесты Add',
        '',
        'Проверено: ' + new Date().toISOString() + '. Реальный production WASM runner проверил `int.MinValue`, `int.MaxValue` и их сумму без переполнения.',
        '',
        '| Проверка | Результат | Ожидалось | Получено |',
        '|---|---|---|---|',
        ...(boundaryReport?.tests ?? []).map((test) => '| ' + test.name + ' | ' + (test.passed ? 'PASS' : 'FAIL') + ' | ' + tick + escapeCell(test.expected) + tick + ' | ' + tick + escapeCell(test.actual) + tick + ' |'),
        '',
        'Итог: **' + (boundaryReport?.tests?.filter((test) => test.passed).length ?? 0) + '/' + (boundaryReport?.tests?.length ?? 0) + '**.',
        '',
        'Пустые значения для `Add(int, int)` неприменимы: контракт принимает только два `int`.',
    ].join('\n');
    if (process.env.RDLEARN_SKIP_WASM_REPORTS !== '1') {
        await writeFile(path.join(root, 'Docs', 'CF-205_BOUNDARIES_REPORT.md'), boundaryMarkdown, 'utf8');
    }
    if (results.length !== exercises.length || exampleReport.length !== examples.length || exampleFailures.length > 0 || positiveFailures.length > 0 || negativeFailures.length > 0 || !boundariesPassed || boundaryReport.tests.length !== 3 || !stdinPassed || !replayPrototypePassed || !repeatedRunPassed || !outputCapPassed || !streamSeparationPassed || !freeProgramPassed || !diagnosticPositionPassed || !compilerImportsPassed || !testInputsPassed || !jsonPassed) process.exitCode = 1;
} catch (error) {
    console.error(error instanceof Error ? error.stack : String(error));
    process.exitCode = 1;
} finally {
    await browser?.close();
    if (previewProcess && previewProcess.exitCode === null) {
        previewProcess.kill();
        await Promise.race([
            new Promise((resolve) => previewProcess.once('exit', resolve)),
            new Promise((resolve) => setTimeout(resolve, 5_000)),
        ]);
    }
    await rm(pagePath, {force: true});
    await rm(browserScriptPath, {force: true});
    await rm(casesPath, {force: true});
    await rm(webCasesPath, {force: true});
}
