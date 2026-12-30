// Runs the JavaScript, TypeScript, SQL, PostgreSQL, FastAPI and pandas programs of the courses in the same interpreters as the browser does.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import variant from '@jitl/quickjs-wasmfile-release-sync';
import { PGlite } from '@electric-sql/pglite';
import initSqlJs from 'sql.js';
import ts from 'typescript-browser';
import { bundleNodeModule } from '../../packages/node-kit/bundle.ts';
import { createJavaScript } from '../../apps/runner/src/workers/javascript.ts';
import { createPostgres } from '../../apps/runner/src/workers/postgres.ts';
import { executeScript } from '../../apps/runner/src/workers/script-worker.ts';
import { createSql } from '../../apps/runner/src/workers/sqlite.ts';
import { createTypeScript } from '../../apps/runner/src/workers/typescript.ts';
import { readTypeScriptLib, typeScriptLibName } from '../../apps/runner/typescript-lib.ts';
import { findExerciseProblems } from './exercise-tests.mjs';
import { createFastApi } from './fastapi-programs.mjs';
import { createPandas } from './pandas-programs.mjs';
import { createVerifier, isValidExercise, listLessons } from './program-verifier.mjs';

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
const { verifyExercise, verifyLesson, verifyCourseLesson } = createVerifier({
  ...Object.fromEntries(Object.entries(interpreters).map(([language, interpreter]) =>
    [language, (source, data) => executeScript(language, interpreter, source, data)])),
  fastapi: await createFastApi(),
  pandas: await createPandas(),
});

test('the sample exercises follow the content contract', async () => {
  for (const name of readdirSync(new URL('samples/', import.meta.url))) await verifyExercise(readJson(`samples/${name}`));
});

test('SQL fields belong only to SQL exercises, and the first test uses the common data', () => {
  const sql = readJson('samples/sql-ex-sample.json');
  assert.equal(isValidExercise({ ...sql, language: 'javascript' }), false);
  const { database, ...withoutTables } = sql;
  assert.ok(database);
  assert.equal(isValidExercise({ ...withoutTables, language: 'javascript' }), false);
  assert.match(findExerciseProblems({ ...sql, tests: [...sql.tests].reverse() })[0], /first test/);
});

test('an SQL lesson runs its examples over its own tables', async () => {
  const lesson = '```sql database\nCREATE TABLE t (n);\nINSERT INTO t VALUES (1);\n```\n\n```sql run\nSELECT n FROM t;\n```\n\n```text output\nn\n1\n```\n';
  await verifyLesson('sample', lesson);
  await assert.rejects(verifyLesson('sample', lesson.replace('n\n1\n', 'n\n2\n')));
});

test('every JavaScript, TypeScript, SQL, PostgreSQL, FastAPI and pandas program of the courses works as written', async () => {
  for (const lesson of listLessons()) await verifyCourseLesson(lesson);
});
