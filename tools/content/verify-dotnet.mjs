import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { csharpCourseDirectories } from './courses.ts';
import { replaceInputs } from '../../apps/runner/src/workers/test-inputs.ts';

const repoRoot = process.cwd();
const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), 'rdlearn-cf202-'));
const entries = [];

async function runDotnet(projectFile) {
  return new Promise((resolve) => {
    const child = spawn('dotnet', ['run', '--no-launch-profile', '--configuration', 'Release', '--verbosity', 'quiet', '--project', projectFile], {
      cwd: repoRoot,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk) => { stdout += chunk; });
    child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr += chunk; });
    child.on('error', (error) => resolve({ code: -1, stdout, stderr: `${stderr}${error.message}` }));
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

async function collectExercises(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await collectExercises(fullPath);
    } else if (entry.isFile() && /-ex-\d+\.json$/.test(entry.name) && entry.name.endsWith('.json')) {
      entries.push({ file: fullPath, value: JSON.parse(await readFile(fullPath, 'utf8')) });
    }
  }
}

try {
  for (const directory of csharpCourseDirectories) await collectExercises(path.join(repoRoot, 'content', 'courses', directory));
  entries.sort((a, b) => a.value.id.localeCompare(b.value.id, 'en'));
  const cases = entries.flatMap(({ value }) => value.tests.map((test, index) => ({
    // The first test keeps the exercise id, which verify-wasm looks up in the report.
    id: index === 0 ? value.id : `${value.id}/${test.id}`,
    source: replaceInputs(value.solution, test.replace ?? []),
    expected: test.expectedStdout,
  })));
  async function verify({ id, source, expected }) {
    // Not nested: a project would compile the sources of a directory inside it.
    const projectDirectory = path.join(temporaryRoot, id.replace('/', '-'));
    const projectFile = path.join(projectDirectory, 'solution.csproj');
    const sourceFile = path.join(projectDirectory, 'Program.cs');
    await mkdir(projectDirectory, { recursive: true });
    await writeFile(projectFile, '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net10.0</TargetFramework><InvariantGlobalization>true</InvariantGlobalization><WarningLevel>0</WarningLevel><ImplicitUsings>disable</ImplicitUsings><Nullable>enable</Nullable></PropertyGroup></Project>', 'utf8');
    await writeFile(sourceFile, `using System;\n${source}\n`, 'utf8');
    const result = await runDotnet(projectFile);
    const normalizeNewlines = (value) => value.replace(/\r\n/g, '\n');
    const passed = result.code === 0 && normalizeNewlines(result.stdout) === normalizeNewlines(expected);
    return { id, passed, expected, result };
  }

  const results = [];
  const batchSize = Math.max(4, Math.floor(os.availableParallelism() / 2));
  for (let offset = 0; offset < cases.length; offset += batchSize) {
    results.push(...await Promise.all(cases.slice(offset, offset + batchSize).map(verify)));
  }
  for (const { id, passed, expected, result } of results) {
    if (passed) console.log(`PASS ${id}`);
    else {
      console.error(`FAIL ${id}`);
      if (result.code !== 0) console.error(result.stderr || `dotnet exited with code ${result.code}`);
      else console.error(`stdout mismatch\nexpected: ${JSON.stringify(expected)}\nactual:   ${JSON.stringify(result.stdout)}`);
    }
  }
  const failed = results.filter((result) => !result.passed).length;
  console.log(`CF-202: ${cases.length - failed}/${cases.length} .NET reference solutions passed.`);
  const report = [
    '# CF-202 — .NET эталонные решения',
    '',
    `Проверено: ${new Date().toISOString()}. Цель: .NET 10, отдельный временный console-проект для каждого упражнения. Сравнение stdout точное, с нормализацией только CRLF/LF.`,
    '',
    '| ID | Результат | Ожидаемый stdout |',
    '|---|---|---|',
    ...results.map(({ id, passed, expected }) => `| ${id} | ${passed ? 'PASS' : 'FAIL'} | \`${String(expected ?? '').replaceAll('`', '\\`').replaceAll('|', '\\|').replaceAll('\n', '\\n')}\` |`),
    '',
    `Итог: **${cases.length - failed}/${cases.length}**.`,
    '',
    'Повторить: `npm run content:verify-dotnet`.',
  ].join('\n');
  await writeFile(path.join(repoRoot, 'Docs', 'CF-202_DOTNET_REPORT.md'), report, 'utf8');
  if (cases.length === 0 || failed > 0) process.exitCode = 1;
} finally {
  await rm(temporaryRoot, { recursive: true, force: true });
}
