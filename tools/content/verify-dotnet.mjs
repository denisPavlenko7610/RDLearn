import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { aspnetCourseDirectories, csharpCourseDirectories, dotnetLanguages } from './courses.ts';
import { runDotnetPrograms } from './dotnet-programs.mjs';
import { webImports } from '../../apps/runner/src/workers/aspnet-imports.ts';
import { replaceInputs } from '../../apps/runner/src/workers/test-inputs.ts';

const repoRoot = process.cwd();
const entries = [];

async function collectExercises(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await collectExercises(fullPath);
    } else if (entry.isFile() && /-ex-\d+\.json$/.test(entry.name) && entry.name.endsWith('.json')) {
      const value = JSON.parse(await readFile(fullPath, 'utf8'));
      if (dotnetLanguages.includes(value.language)) entries.push({ file: fullPath, value });
    }
  }
}

for (const directory of [...csharpCourseDirectories, ...aspnetCourseDirectories]) await collectExercises(path.join(repoRoot, 'content', 'courses', directory));
entries.sort((a, b) => a.value.id.localeCompare(b.value.id, 'en'));
const cases = entries.flatMap(({ value }) => value.tests.map((test, index) => ({
  // The first test keeps the exercise id, which verify-wasm looks up in the report.
  id: index === 0 ? value.id : `${value.id}/${test.id}`,
  source: replaceInputs(value.solution, test.replace ?? []),
  imports: value.language === 'aspnet' ? webImports : 'using System;',
  requests: test.requests,
  expected: test.expectedStdout,
})));
const outputs = await runDotnetPrograms(cases.map(({ imports, source, requests }) => ({ source: `${imports}\n${source}\n`, nullable: true, requests })));
const results = cases.map(({ id, expected }, index) => ({
  id,
  expected,
  result: outputs[index],
  passed: outputs[index].code === 0 && outputs[index].stdout === expected.replace(/\r\n/g, '\n'),
}));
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
  `Проверено: ${new Date().toISOString()}. Цель: .NET 10, отдельная консольная программа и процесс для каждого упражнения. Сравнение stdout точное, с нормализацией только CRLF/LF.`,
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
