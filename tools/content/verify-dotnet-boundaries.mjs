import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const repoRoot = process.cwd();
const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), 'rdlearn-cf205-'));
const cases = [
  { name: 'int minimum', left: -2147483648, right: 0, expected: -2147483648 },
  { name: 'int maximum', left: 2147483647, right: 0, expected: 2147483647 },
  { name: 'opposite bounds', left: -2147483648, right: 2147483647, expected: -1 },
];
const projectDirectory = path.join(temporaryRoot, 'AddBoundaries');
const projectFile = path.join(projectDirectory, 'AddBoundaries.csproj');

async function runDotnet() {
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

try {
  await mkdir(projectDirectory, { recursive: true });
  await writeFile(projectFile, '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net11.0</TargetFramework><ImplicitUsings>disable</ImplicitUsings><Nullable>enable</Nullable></PropertyGroup></Project>', 'utf8');
  const source = [
    'using System;',
    'public static class Solution { public static int Add(int left, int right) => left + right; }',
    'public static class Program {',
    '  public static void Main() {',
    ...cases.map(({ name, left, right }) => `    Console.WriteLine("${name}|" + Solution.Add(${left}, ${right}));`),
    '  }',
    '}',
  ].join(String.fromCharCode(10));
  await writeFile(path.join(projectDirectory, 'Program.cs'), source, 'utf8');
  const result = await runDotnet();
  const actual = result.stdout.trim().split(String.fromCharCode(10)).map((line) => line.replace(String.fromCharCode(13), ''));
  const passed = result.code === 0 && cases.every(({ name, expected }, index) => actual[index] === `${name}|${expected}`) && actual.length === cases.length;
  if (passed) {
    for (const { name } of cases) console.log(`PASS ${name}`);
  } else {
    console.error(result.stderr || result.stdout || `dotnet exited with code ${result.code}`);
    console.error(`Expected ${cases.map(({ name, expected }) => `${name}|${expected}`).join(', ')}; got ${JSON.stringify(actual)}`);
  }
  const rows = cases.map(({ name, left, right, expected }, index) => `| ${name} | ${left} + ${right} | ${expected} | ${passed && actual[index] === `${name}|${expected}` ? 'PASS' : 'FAIL'} |`);
  const report = [
    '# CF-205 — .NET границы int',
    '',
    `Проверено: ${new Date().toISOString()}. Исполнена настоящая программа на .NET 11.`,
    '',
    '| Сценарий | Вход | Ожидаемый результат | Итог |',
    '|---|---:|---:|---|',
    ...rows,
    '',
    `Итог: **${passed ? cases.length : 0}/${cases.length}**.`,
    '',
    'Повторить: `npm run content:verify-dotnet-boundaries`.',
  ].join(String.fromCharCode(10));
  await writeFile(path.join(repoRoot, 'Docs', 'CF-205_DOTNET_BOUNDARIES.md'), report, 'utf8');
  if (!passed) process.exitCode = 1;
} finally {
  await rm(temporaryRoot, { recursive: true, force: true });
}