import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readExamples } from './lesson-blocks.mjs';

const root = process.cwd();
const runnerRoot = path.join(root, 'apps', 'runner');
const distRoot = path.join(runnerRoot, 'dist');
const pagePath = path.join(distRoot, 'wasm-verification.html');
const browserScriptPath = path.join(distRoot, 'wasm-verification-browser.js');
const casesPath = path.join(distRoot, 'wasm-verification-cases.json');
const contentRoot = path.join(root, 'content', 'courses', 'csharp', 'basic');
const edgePath = process.env.RDLEARN_EDGE_PATH ?? path.join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe');
const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), 'rdlearn-cf203-'));
const exercises = [];
let previewPort;
let browserPort;
let previewProcess;
let browserProcess;
let browserConnection;
let pageConnection;
let previewOutput = '';
let browserOutput = '';

async function getFreePort() {
  const server = http.createServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await collect(file);
    else if (entry.isFile() && entry.name.startsWith('cs-ex-') && entry.name.endsWith('.json')) {
      exercises.push(JSON.parse(await readFile(file, 'utf8')));
    }
  }
}

async function collectLessonExamples() {
  const examples = [];
  for (const lesson of (await readdir(contentRoot)).filter((name) => name.startsWith('cs-lesson-')).sort()) {
    const markdown = await readFile(path.join(contentRoot, lesson, 'lesson.md'), 'utf8');
    readExamples(markdown).forEach((example, index) => examples.push({ ...example, name: lesson + '-' + (index + 1) }));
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
    } catch { /* wait for listener */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Timed out waiting for ' + name + '\n' + getOutput());
}

async function waitForBrowserWebSocket() {
  const endpoint = 'http://127.0.0.1:' + browserPort + '/json/version';
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const version = await (await fetch(endpoint)).json();
      if (version.webSocketDebuggerUrl) return version.webSocketDebuggerUrl;
    } catch { /* wait for Edge */ }
    if (browserProcess.exitCode !== null && browserProcess.exitCode !== 0) throw new Error('Edge exited: ' + browserProcess.exitCode + '\n' + browserOutput);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Timed out waiting for Edge DevTools.\n' + browserOutput);
}

async function waitForPageWebSocket() {
  const endpoint = 'http://127.0.0.1:' + browserPort + '/json/list';
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    try {
      const targets = await (await fetch(endpoint)).json();
      const page = targets.find((target) => target.type === 'page');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch { /* wait for initial page */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('No Edge page target found.');
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    const pending = new Map();
    let nextId = 0;
    const timeout = setTimeout(() => reject(new Error('Timed out connecting to Edge DevTools')), 10_000);
    socket.addEventListener('open', () => {
      clearTimeout(timeout);
      resolve({
        socket,
        command(method, params = {}) {
          const id = ++nextId;
          return new Promise((commandResolve, commandReject) => {
            const commandTimeout = setTimeout(() => {
              pending.delete(id);
              commandReject(new Error('DevTools command timed out: ' + method));
            }, 10_000);
            pending.set(id, {
              resolve: (value) => { clearTimeout(commandTimeout); commandResolve(value); },
              reject: (error) => { clearTimeout(commandTimeout); commandReject(error); },
            });
            socket.send(JSON.stringify({ id, method, params }));
          });
        },
      });
    }, { once: true });
    socket.addEventListener('error', () => {
      clearTimeout(timeout);
      reject(new Error('Could not connect to Edge DevTools WebSocket'));
    }, { once: true });
    socket.addEventListener('message', (event) => {
      let message;
      try { message = JSON.parse(String(event.data)); } catch { return; }
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    });
  });
}

try {
  if (!existsSync(edgePath)) throw new Error('Microsoft Edge not found at ' + edgePath + '; set RDLEARN_EDGE_PATH.');
  const dotnetReport = await readFile(path.join(root, 'Docs', 'CF-202_DOTNET_REPORT.md'), 'utf8');
  await collect(contentRoot);
  exercises.sort((left, right) => left.id.localeCompare(right.id, 'en'));
  if (exercises.length === 0) throw new Error('No C# exercises found.');
  const lessonExamples = await collectLessonExamples();
  const examples = lessonExamples.filter((example) => example.mode !== 'endless');
  for (const exercise of exercises) {
    if (exercise.kind !== 'ConsoleOutput') throw new Error('Unsupported contract in ' + exercise.id + '.');
    exercise.tests.forEach((test, index) => {
      const id = index === 0 ? exercise.id : exercise.id + '/' + test.id;
      if (!dotnetReport.includes('| ' + id + ' | PASS |')) throw new Error('Missing passing .NET result for ' + id + '; run npm run content:verify-dotnet first.');
    });
  }

  const workerFiles = await readdir(path.join(distRoot, 'assets'));
  const workerAsset = workerFiles.find((name) => /^runtime\.worker-[^.]+\.js$/.test(name));
  if (!workerAsset) throw new Error('Production runner worker asset is missing; build the runner first.');
  previewPort = await getFreePort();
  browserPort = await getFreePort();
  await copyFile(path.join(root, 'tools', 'content', 'wasm-verification.html'), pagePath);
  await copyFile(path.join(root, 'tools', 'content', 'wasm-verification-browser.js'), browserScriptPath);
  await writeFile(casesPath, JSON.stringify({ exercises, examples }).replaceAll('<', '\\u003c'), 'utf8');

  const viteEntry = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
  previewProcess = spawn(process.execPath, [viteEntry, 'preview', '--host', '127.0.0.1', '--port', String(previewPort), '--strictPort'], {
    cwd: runnerRoot, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  });
  previewProcess.stdout.setEncoding('utf8').on('data', (chunk) => { previewOutput += chunk; });
  previewProcess.stderr.setEncoding('utf8').on('data', (chunk) => { previewOutput += chunk; });
  const testUrl = 'http://127.0.0.1:' + previewPort + '/wasm-verification.html?worker=' + encodeURIComponent('/assets/' + workerAsset);
  await waitForHttp(testUrl, previewProcess, 'Vite preview', () => previewOutput.slice(-2_000));

  browserProcess = spawn(edgePath, [
    '--headless=new', '--disable-gpu', '--disable-background-networking', '--no-first-run',
    '--remote-allow-origins=*', '--remote-debugging-port=' + browserPort,
    '--user-data-dir=' + path.join(temporaryRoot, 'edge-profile'), 'about:blank',
  ], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  browserProcess.stdout.setEncoding('utf8').on('data', (chunk) => { browserOutput += chunk; });
  browserProcess.stderr.setEncoding('utf8').on('data', (chunk) => { browserOutput += chunk; });
  browserConnection = await connect(await waitForBrowserWebSocket());
  pageConnection = await connect(await waitForPageWebSocket());
  await pageConnection.command('Page.enable');
  await pageConnection.command('Runtime.enable');
  await pageConnection.command('Page.navigate', { url: testUrl });

  const deadline = Date.now() + 300_000;
  let results;
  let exampleReport;
  let boundaryReport;
  let stdinReport;
  let repeatedRunReport;
  let outputCapReport;
  let streamSeparationReport;
  let freeProgramReport;
  let diagnosticPositionReport;
  let testInputsReport;
  while (Date.now() < deadline) {
    const evaluation = await pageConnection.command('Runtime.evaluate', {
      expression: 'window.__rdlearnReport',
      returnByValue: true,
    });
    const reportState = evaluation.result?.value;
    if (reportState?.state === 'complete') {
      results = reportState.results;
      exampleReport = reportState.examples;
      boundaryReport = reportState.boundaries;
      stdinReport = reportState.stdin;
      repeatedRunReport = reportState.repeatedRun;
      outputCapReport = reportState.outputCap;
      streamSeparationReport = reportState.streamSeparation;
      freeProgramReport = reportState.freeProgram;
      diagnosticPositionReport = reportState.diagnosticPosition;
      testInputsReport = reportState.testInputs;
      break;
    }
    if (reportState?.state === 'error') throw new Error(reportState.error);
    if (browserProcess.exitCode !== null && browserProcess.exitCode !== 0) throw new Error('Edge exited: ' + browserOutput);
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  if (!Array.isArray(results)) throw new Error('Timed out waiting for browser WASM results.');

  const positiveFailures = results.filter((result) => !result.passed);
  const negativeFailures = results.filter((result) => !result.negativeRejected);
  const boundariesPassed = boundaryReport?.passed === true;
  const stdinPassed = stdinReport?.passed === true;
  const repeatedRunPassed = repeatedRunReport?.passed === true;
  const outputCapPassed = outputCapReport?.passed === true;
  const streamSeparationPassed = streamSeparationReport?.passed === true;
  const freeProgramPassed = freeProgramReport?.passed === true;
  const diagnosticPositionPassed = diagnosticPositionReport?.passed === true;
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
  console.log('CF-2333: ' + (exampleReport.length - exampleFailures.length) + '/' + examples.length + ' lesson examples behave as shown; ' + (lessonExamples.length - examples.length) + ' endless skipped.');
  console.log('CF-205: ' + (boundaryReport?.tests?.filter((test) => test.passed).length ?? 0) + '/' + (boundaryReport?.tests?.length ?? 0) + ' integer boundary tests passed.');
  console.log('CF-079: ' + (stdinPassed ? 'PASS' : 'FAIL') + ' — ' + JSON.stringify(stdinReport ?? null));
  console.log('CF-095: ' + (repeatedRunPassed ? 'PASS' : 'FAIL') + ' — repeated runs in one Worker reset static state.');
  if (!repeatedRunPassed) console.error('CF-095 diagnostics: ' + JSON.stringify(repeatedRunReport ?? null));
  console.log('CF-086: ' + (outputCapPassed ? 'PASS' : 'FAIL') + ' — status ' + (outputCapReport?.status ?? 'n/a') + ', stdout ' + (outputCapReport?.stdoutLength ?? 'n/a') + '/16384 chars, stderr ' + (outputCapReport?.stderrLength ?? 'n/a') + '/4096 chars.');
  if (!outputCapPassed) console.error('CF-086 diagnostics: ' + JSON.stringify(outputCapReport?.diagnostics ?? []));
  console.log('CF-080: ' + (streamSeparationPassed ? 'PASS' : 'FAIL') + ' — Run and Check preserve separate stdout/stderr channels.');
  if (!streamSeparationPassed) console.error('CF-080 diagnostics: ' + JSON.stringify(streamSeparationReport ?? null));
  console.log('CF-081: ' + (diagnosticPositionPassed ? 'PASS' : 'FAIL') + ' — compile diagnostics point to their source line and column.');
  if (!diagnosticPositionPassed) console.error('CF-081 diagnostics: ' + JSON.stringify(diagnosticPositionReport ?? null));
  console.log('CF-2220: ' + (freeProgramPassed ? 'PASS' : 'FAIL') + ' — free program runs without tests and an unhandled exception is a runtime error.');
  if (!freeProgramPassed) console.error('CF-2220 diagnostics: ' + JSON.stringify(freeProgramReport ?? null));
  const testInputsPassed = testInputsReport?.passed === true;
  console.log('CF-2231: ' + (testInputsPassed ? 'PASS' : 'FAIL') + ' — every data set runs separately; check time for one, two and three sets: ' + testInputsReport?.durationsMs?.join(' / ') + ' ms.');
  if (!testInputsPassed) console.error('CF-2231 diagnostics: ' + JSON.stringify(testInputsReport ?? null));
  const tick = String.fromCharCode(96);
  const escapeCell = (value) => String(value ?? '').replaceAll(tick, '\\' + tick).replaceAll('|', '\\|').replaceAll('\n', '\\n');
  const wasmReport = [
    '# CF-203 — C# эталоны в браузерном WASM runner',
    '',
    'Проверено: ' + new Date().toISOString() + '. Microsoft Edge headless загрузил production preview runner; задания отправлены в собранный runtime Worker через контракт Check. stdout сравнивался с эталоном CF-202 (.NET 10); нормализованы только CRLF/LF.',
    '',
    '| ID | Результат | Статус runner | Ожидалось | Получено |',
    '|---|---|---|---|---|',
    ...results.map((result) => '| ' + result.id + ' | ' + (result.passed ? 'PASS' : 'FAIL') + ' | ' + result.status + ' | ' + tick + escapeCell(result.expected) + tick + ' | ' + tick + escapeCell(result.actual) + tick + ' |'),
    '',
    'Итог: **' + (results.length - positiveFailures.length) + '/' + exercises.length + '**.',
    '',
    'Повторить: `npm run content:verify-wasm` (требуется установленный Microsoft Edge и отчёт CF-202).',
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
  if (results.length !== exercises.length || exampleReport.length !== examples.length || exampleFailures.length > 0 || positiveFailures.length > 0 || negativeFailures.length > 0 || !boundariesPassed || boundaryReport.tests.length !== 3 || !stdinPassed || !repeatedRunPassed || !outputCapPassed || !streamSeparationPassed || !freeProgramPassed || !diagnosticPositionPassed || !testInputsPassed) process.exitCode = 1;
} catch (error) {
  console.error(error instanceof Error ? error.stack : String(error));
  process.exitCode = 1;
} finally {
  try { pageConnection?.socket.close(); } catch { /* already closed */ }
  if (browserConnection?.socket.readyState === WebSocket.OPEN) {
    try { await browserConnection.command('Browser.close'); } catch { /* Edge may already be closing */ }
    try { browserConnection.socket.close(); } catch { /* already closed */ }
  }
  for (const child of [browserProcess, previewProcess]) {
    if (!child || child.exitCode !== null) continue;
    child.kill();
    await Promise.race([
      new Promise((resolve) => child.once('exit', resolve)),
      new Promise((resolve) => setTimeout(resolve, 5_000)),
    ]);
  }
  await rm(pagePath, { force: true });
  await rm(browserScriptPath, { force: true });
  await rm(casesPath, { force: true });
  try { await rm(temporaryRoot, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); }
  catch (error) { console.error('Could not remove temporary browser profile: ' + (error instanceof Error ? error.message : String(error))); }
}
