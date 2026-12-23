// Checks the production runner build with its production CSP: what a learner's program can reach and what it can break.
// Run after `npm run build`.
import { spawn } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { chromium } from '@playwright/test';

const root = process.cwd();
const runnerRoot = path.join(root, 'apps', 'runner');
const asset = (await readdir(path.join(runnerRoot, 'dist', 'assets'))).find((name) => /^runtime\.worker-[^.]+\.js$/.test(name));
if (!asset) throw new Error('Production runner worker asset is missing; run npm run build first.');

const programs = {
  'JavaScript interop does not compile': {
    source: 'using System.Runtime.InteropServices.JavaScript;\nConsole.WriteLine(JSHost.GlobalThis.HasProperty("fetch"));',
    expect: ({ status }) => status === 'compile-error',
  },
  'HTTP requests do not compile': {
    source: 'using System.Net.Http;\nnew HttpClient().GetStringAsync("https://example.com/");',
    expect: ({ status }) => status === 'compile-error',
  },
  'files of the host are absent': {
    source: 'Console.WriteLine(System.IO.File.Exists("C:/Windows/win.ini") || System.IO.File.Exists("/etc/hosts.allow"));',
    expect: ({ status, stdout }) => status === 'compile-error' || stdout === 'False\n',
  },
  'running out of memory is an ordinary error': {
    source: 'var blocks = new System.Collections.Generic.List<byte[]>();\nwhile (true) { var block = new byte[50000000]; for (int i = 0; i < block.Length; i += 4096) block[i] = 1; blocks.Add(block); }',
    expect: ({ status, stderr, restartRequired }) => status === 'runtime-error' && stderr.includes('OutOfMemoryException') && !restartRequired,
    survives: true,
  },
  'endless output is stopped': {
    source: 'while (true) Console.WriteLine("line");',
    expect: ({ status, stderr }) => status === 'runtime-error' && stderr.includes('OutputLimitException') && !stderr.includes('__RDLearn'),
    survives: true,
  },
  'endless partial output is stopped': {
    source: 'while (true) Console.Write("part");',
    expect: ({ status, stderr }) => status === 'runtime-error' && stderr.includes('OutputLimitException'),
    survives: true,
  },
  'allowed output is complete': {
    source: 'for (int i = 0; i < 10000; i++) Console.WriteLine(i);',
    expect: ({ status }) => status === 'success',
    survives: true,
  },
  'endless recursion asks for a new worker': {
    source: 'int Next(int n) => Next(n + 1) + 1;\nConsole.WriteLine(Next(0));',
    expect: ({ status, stderr, restartRequired }) => status === 'runtime-error' && restartRequired === true && !stderr.includes('[object'),
  },
  'a property that sets itself asks for a new worker': {
    source: 'new Battery().Charge = 1;\nclass Battery { public int Charge { get => 0; set { Charge = value; } } }',
    expect: ({ status, restartRequired }) => status === 'runtime-error' && restartRequired === true,
  },
  'closing the process asks for a new worker': {
    source: 'Environment.FailFast("stop");',
    expect: ({ status, restartRequired }) => status === 'runtime-error' && restartRequired === true,
  },
};

const port = await new Promise((resolve) => {
  const server = net.createServer().listen(0, '127.0.0.1', () => {
    const address = server.address();
    server.close(() => resolve(address.port));
  });
});
const origin = 'http://127.0.0.1:' + port;
const preview = spawn(
  process.execPath,
  [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
  { cwd: runnerRoot, windowsHide: true, stdio: 'ignore' },
);
let browser;
let failed = 0;
function report(name, passed, details) {
  if (passed) return console.log('PASS ' + name);
  failed += 1;
  console.error('FAIL ' + name + ' — ' + JSON.stringify(details));
}

async function openWorker() {
  const page = await browser.newPage();
  await page.goto(origin + '/favicon.svg');
  const started = page.waitForEvent('worker');
  await page.evaluate((url) => {
    window.runner = new Worker(url, { type: 'module' });
    window.runProgram = (id, source) =>
      new Promise((resolve) => {
        const timer = setTimeout(() => resolve({ status: 'no answer in 60 s' }), 60_000);
        const listen = ({ data }) => {
          if (data?.id !== id) return;
          clearTimeout(timer);
          window.runner.removeEventListener('message', listen);
          resolve(data);
        };
        window.runner.addEventListener('message', listen);
        window.runner.postMessage({ id, action: 'run', source, tests: [] });
      });
  }, '/assets/' + asset);
  const worker = await started;
  return { page, worker, run: (id, source) => page.evaluate(([requestId, code]) => window.runProgram(requestId, code), [id, source]) };
}

try {
  for (let attempt = 0; ; attempt += 1) {
    if (await fetch(origin).then((response) => response.ok, () => false)) break;
    if (attempt === 60) throw new Error('The runner preview did not start.');
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  browser = await chromium.launch(process.platform === 'win32' ? { channel: 'msedge' } : {});

  // Code that escaped from .NET would run here, in the worker itself.
  const { page, worker, run } = await openWorker();
  await run('warm-up', 'Console.WriteLine(1);');
  const reach = await worker.evaluate(async () => {
    // Without this evidence a machine that is offline would look protected.
    const blockedByPolicy = [];
    addEventListener('securitypolicyviolation', (event) => blockedByPolicy.push(event.effectiveDirective));
    const attempt = (action) => Promise.resolve().then(action).then(() => 'allowed', (error) => error.name);
    const result = {
      externalFetch: await attempt(() => fetch('https://example.com/', { mode: 'no-cors' })),
      externalSocket: await new Promise((resolve) => {
        try {
          const socket = new WebSocket('wss://example.com/');
          socket.onopen = () => resolve('allowed');
          socket.onerror = () => resolve('blocked');
        } catch (error) {
          resolve(error.name);
        }
      }),
      externalModule: await attempt(() => import('https://example.com/module.js')),
      localStorage: typeof localStorage,
      document: typeof document,
      databases: (await indexedDB.databases()).map(({ name }) => name),
    };
    await new Promise((resolve) => setTimeout(resolve, 200));
    return { ...result, blockedByPolicy };
  });
  report('network outside the runner origin is blocked', [reach.externalFetch, reach.externalSocket, reach.externalModule].every((result) => result !== 'allowed') && reach.blockedByPolicy.filter((directive) => directive === 'connect-src').length === 2 && reach.blockedByPolicy.some((directive) => directive.startsWith('script-src')), reach);
  report('page storage and DOM are absent in the worker', reach.localStorage === 'undefined' && reach.document === 'undefined', reach);
  report('progress of the site is not stored on the runner origin', !reach.databases.includes('rdlearn-progress'), reach);
  await page.close();

  const queue = Object.entries(programs);
  await Promise.all(
    [0, 1, 2].map(async () => {
      while (queue.length > 0) {
        const [name, { source, expect, survives }] = queue.shift();
        const opened = await openWorker();
        const result = await opened.run('case', source);
        const next = survives ? await opened.run('next', 'Console.WriteLine("alive");') : undefined;
        report(name, expect(result) && (!survives || next.stdout === 'alive\n'), { result: { ...result, stdout: result.stdout?.slice(0, 200) }, next });
        await opened.page.close();
      }
    }),
  );
  console.log('CF-2235: ' + (failed === 0 ? 'PASS' : failed + ' failed') + ' — runner isolation and limits.');
} catch (error) {
  failed += 1;
  console.error(error);
} finally {
  await browser?.close();
  preview.kill();
}
if (failed > 0) process.exitCode = 1;
