// Runs the JavaScript, TypeScript, SQL and PostgreSQL programs of the courses in the same interpreters as the browser does.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import variant from '@jitl/quickjs-wasmfile-release-sync';
import { PGlite } from '@electric-sql/pglite';
import Ajv from 'ajv';
import initSqlJs from 'sql.js';
import ts from 'typescript-browser';
import { checkOutput } from '../../apps/runner/src/workers/check.ts';
import { bundleNodeModule } from '../../packages/node-kit/bundle.ts';
import { createJavaScript } from '../../apps/runner/src/workers/javascript.ts';
import { createPostgres } from '../../apps/runner/src/workers/postgres.ts';
import { executeScript } from '../../apps/runner/src/workers/script-worker.ts';
import { createSql } from '../../apps/runner/src/workers/sqlite.ts';
import { createTypeScript } from '../../apps/runner/src/workers/typescript.ts';
import { readTypeScriptLib, typeScriptLibName } from '../../apps/runner/typescript-lib.ts';
import { parsePredict } from '../../apps/web/src/learning/lessons/activities/light-steps.ts';
import { courseDirectories } from './courses.ts';
import { findExerciseProblems } from './exercise-tests.mjs';
import { readBlocks, readExamples } from './lesson-blocks.mjs';

const require = createRequire(import.meta.url);
const wasm = readFileSync(require.resolve('@jitl/quickjs-wasmfile-release-sync/wasm'));
const javascript = createJavaScript(variant, await WebAssembly.compile(wasm), { read: bundleNodeModule, sqlite: () => initSqlJs() });
const startServer = () => PGlite.create();
const interpreters = {
  javascript: (source, write) => javascript(source, write),
  typescript: createTypeScript(ts, readTypeScriptLib(), typeScriptLibName, javascript),
  sql: createSql(await initSqlJs()),
  postgres: createPostgres(await startServer(), startServer),
};
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const readJson = (path) => JSON.parse(read(path));
const isValid = new Ajv({ strict: true }).compile(readJson('../../content/schemas/exercise.schema.json'));

const check = ({ language, database, tests }, source) =>
  checkOutput(source, tests.map(({ id, ...rest }) => ({ name: id, ...rest })), (code, { setup, query }) =>
    executeScript(language, interpreters[language], code, { database, setup, query }));

async function verifyExercise(exercise) {
  assert.ok(isValid(exercise), `${exercise.id}: ${JSON.stringify(isValid.errors)}`);
  assert.deepEqual(findExerciseProblems(exercise), [], exercise.id);
  const solved = await check(exercise, exercise.solution);
  assert.equal(solved.status, 'passed', `${exercise.id}: ${JSON.stringify(solved)}`);
  assert.notEqual((await check(exercise, exercise.starterCode)).status, 'passed', `${exercise.id}: the starter code passes`);
}

async function verifyLesson(id, markdown) {
  const blocks = readBlocks(markdown);
  const language = blocks.find((block) => block.flags.includes('run'))?.language;
  if (!Object.hasOwn(interpreters, language ?? '')) return;
  const database = blocks.find((block) => ['sql', 'postgres'].includes(block.language) && block.flags.includes('database'))?.source;
  const run = (source) => executeScript(language, interpreters[language], source, { database });
  const outcomes = { run: 'completed', broken: 'compile-error', crash: 'runtime-error' };
  for (const { source, mode, expected } of readExamples(markdown).filter((example) => example.mode !== 'endless')) {
    const result = await run(source);
    assert.equal(result.outcome, outcomes[mode], `${id}: ${source}\n${result.stderr}`);
    if (expected !== undefined) assert.equal(result.fullStdout, expected, `${id}: ${source}`);
  }
  for (const block of blocks.filter((block) => block.language === 'predict')) {
    const predict = parsePredict(block.source);
    if (predict) assert.equal((await run(predict.code)).fullStdout, `${predict.answer}\n`, `${id}: ${predict.code}`);
  }
}

test('the sample exercises follow the content contract', async () => {
  for (const name of readdirSync(new URL('samples/', import.meta.url))) await verifyExercise(readJson(`samples/${name}`));
});

test('SQL fields belong only to SQL exercises, and the first test uses the common data', () => {
  const sql = readJson('samples/sql-ex-sample.json');
  assert.equal(isValid({ ...sql, language: 'javascript' }), false);
  const { database, ...withoutTables } = sql;
  assert.ok(database);
  assert.equal(isValid({ ...withoutTables, language: 'javascript' }), false);
  assert.match(findExerciseProblems({ ...sql, tests: [...sql.tests].reverse() })[0], /first test/);
});

test('an SQL lesson runs its examples over its own tables', async () => {
  const lesson = '```sql database\nCREATE TABLE t (n);\nINSERT INTO t VALUES (1);\n```\n\n```sql run\nSELECT n FROM t;\n```\n\n```text output\nn\n1\n```\n';
  await verifyLesson('sample', lesson);
  await assert.rejects(verifyLesson('sample', lesson.replace('n\n1\n', 'n\n2\n')));
});

test('every JavaScript, TypeScript, SQL and PostgreSQL program of the courses works as written', async () => {
  for (const directory of courseDirectories) {
    const root = `../../content/courses/${directory}/`;
    for (const lessonId of readJson(`${root}course.json`).modules.flatMap((module) => module.lessonIds)) {
      await verifyLesson(lessonId, read(`${root}${lessonId}/lesson.md`));
      for (const exerciseId of readJson(`${root}${lessonId}/lesson.json`).exerciseIds) {
        const exercise = readJson(`${root}${lessonId}/${exerciseId}.json`);
        if (Object.hasOwn(interpreters, exercise.language)) await verifyExercise(exercise);
      }
    }
  }
});
