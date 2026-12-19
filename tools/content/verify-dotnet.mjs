import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const repoRoot = process.cwd();
const packageRoot = path.join(repoRoot, 'content', 'courses', 'csharp', 'basic');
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
    } else if (entry.isFile() && entry.name.startsWith('cs-ex-') && entry.name.endsWith('.json')) {
      entries.push({ file: fullPath, value: JSON.parse(await readFile(fullPath, 'utf8')) });
    }
  }
}

try {
  await collectExercises(packageRoot);
  entries.sort((a, b) => a.value.id.localeCompare(b.value.id, 'en'));
  async function verify(entry) {
    const exercise = entry.value;
    const projectDirectory = path.join(temporaryRoot, exercise.id);
    const projectFile = path.join(projectDirectory, `${exercise.id}.csproj`);
    const sourceFile = path.join(projectDirectory, 'Program.cs');
    await mkdir(projectDirectory, { recursive: true });
    await writeFile(projectFile, '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net10.0</TargetFramework><ImplicitUsings>disable</ImplicitUsings><Nullable>enable</Nullable></PropertyGroup></Project>', 'utf8');
    await writeFile(sourceFile, `using System;\n${exercise.solution}\n`, 'utf8');
    const result = await runDotnet(projectFile);
    const expected = exercise.tests.length === 1 ? exercise.tests[0].expectedStdout : undefined;
    const normalizeNewlines = (value) => value.replace(/\r\n/g, '\n');
    const passed = result.code === 0 && expected !== undefined && normalizeNewlines(result.stdout) === normalizeNewlines(expected);
    return { id: exercise.id, passed, expected, result };
  }

  const results = [];
  for (let offset = 0; offset < entries.length; offset += 4) {
    results.push(...await Promise.all(entries.slice(offset, offset + 4).map(verify)));
  }
  for (const { id, passed, expected, result } of results) {
    if (passed) console.log(`PASS ${id}`);
    else {
      console.error(`FAIL ${id}`);
      if (result.code !== 0) console.error(result.stderr || `dotnet exited with code ${result.code}`);
      else if (expected === undefined) console.error('expected exactly one ConsoleOutput test for this reference check');
      else console.error(`stdout mismatch\nexpected: ${JSON.stringify(expected)}\nactual:   ${JSON.stringify(result.stdout)}`);
    }
  }
  const failed = results.filter((result) => !result.passed).length;
  console.log(`CF-202: ${entries.length - failed}/${entries.length} .NET reference solutions passed.`);
  const report = [
    '# CF-202 — .NET эталонные решения',
    '',
    `Проверено: ${new Date().toISOString()}. Цель: .NET 10, отдельный временный console-проект для каждого упражнения. Сравнение stdout точное, с нормализацией только CRLF/LF.`,
    '',
    '| ID | Результат | Ожидаемый stdout |',
    '|---|---|---|',
    ...results.map(({ id, passed, expected }) => `| ${id} | ${passed ? 'PASS' : 'FAIL'} | \`${String(expected ?? '').replaceAll('`', '\\`').replaceAll('|', '\\|').replaceAll('\n', '\\n')}\` |`),
    '',
    `Итог: **${entries.length - failed}/${entries.length}**.`,
    '',
    'Повторить: `npm run content:verify-dotnet`.',
  ].join('\n');
  await writeFile(path.join(repoRoot, 'Docs', 'CF-202_DOTNET_REPORT.md'), report, 'utf8');
  if (entries.length !== 40 || failed > 0) process.exitCode = 1;
} finally {
  await rm(temporaryRoot, { recursive: true, force: true });
}
