// Runs every example, predicted output and solution of the Lua courses in the interpreter that the site uses.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { LuaFactory } from 'wasmoon';
import { luaCourseDirectories } from './courses.ts';
import { readBlocks, readExamples } from './lesson-blocks.mjs';
import { createLua } from '../../apps/runner/src/workers/lua.ts';
import { executeScript } from '../../apps/runner/src/workers/script-worker.ts';
import { replaceInputs } from '../../apps/runner/src/workers/test-inputs.ts';
import { parsePredict } from '../../apps/web/src/learning/lessons/activities/light-steps.ts';

const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));
const programs = [];

for (const course of luaCourseDirectories) {
  const root = path.join('content', 'courses', course);
  const manifest = await readJson(path.join(root, 'course.json'));
  for (const lessonId of manifest.modules.flatMap((module) => module.lessonIds)) {
    const directory = path.join(root, lessonId);
    const markdown = await readFile(path.join(directory, 'lesson.md'), 'utf8');
    readExamples(markdown).forEach((example, index) => programs.push({ ...example, name: `${lessonId} example ${index + 1}` }));
    for (const { flags, source } of readBlocks(markdown).filter(({ language }) => language === 'predict')) {
      const predict = parsePredict(source);
      if (predict) programs.push({ name: `${lessonId} ${flags[0]}`, mode: 'run', source: predict.code, expected: `${predict.answer}\n` });
    }
    for (const exerciseId of (await readJson(path.join(directory, 'lesson.json'))).exerciseIds) {
      const { solution, starterCode, tests } = await readJson(path.join(directory, `${exerciseId}.json`));
      for (const { id, replace = [], expectedStdout } of tests) {
        programs.push({ name: `${exerciseId}/${id}`, mode: 'run', source: replaceInputs(solution, replace), expected: expectedStdout });
      }
      // The starter code must not pass the check by itself.
      programs.push({ name: `${exerciseId}/starter`, mode: 'starter', source: starterCode, expected: tests[0].expectedStdout });
    }
  }
}

const outcomes = { run: 'completed', broken: 'compile-error', crash: 'runtime-error' };
const lua = createLua(new LuaFactory());
let failed = 0;
for (const { name, mode, source, expected } of programs) {
  const { outcome, fullStdout, stderr, diagnostics } = await executeScript('Lua', lua, source);
  const passed = mode === 'starter'
    ? outcome !== 'completed' || fullStdout !== expected
    : outcome === outcomes[mode] && (mode !== 'run' || fullStdout === expected);
  if (passed) continue;
  failed += 1;
  console.error(`- ${name} (${mode}) ${outcome}, expected ${JSON.stringify(expected)}, got ${JSON.stringify(fullStdout)} ${stderr} ${diagnostics[0]?.message ?? ''}`);
}

console.log(`Lua courses: ${programs.length} programs run, ${failed} problem(s).`);
if (programs.length === 0 || failed > 0) process.exitCode = 1;
