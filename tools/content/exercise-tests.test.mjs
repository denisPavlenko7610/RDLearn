import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import Ajv from 'ajv';
import { findExerciseProblems } from './exercise-tests.mjs';

const root = new URL('../../content/', import.meta.url);
const readJson = (name) => JSON.parse(readFileSync(new URL(name, root), 'utf8'));
const isValid = new Ajv({ strict: true }).compile(readJson('schemas/exercise.schema.json'));
const authored = readJson('courses/csharp/basic/cs-lesson-001/cs-ex-001.json');

const colder = {
  id: 'colder',
  replace: [{ from: 'int energy = 95;', to: 'int energy = 10;' }],
  expectedStdout: 'ECO\n',
};
const exercise = (...extra) => ({
  ...authored,
  starterCode: 'int energy = 95;\n// Выбери режим\n',
  solution: 'int energy = 95;\nConsole.WriteLine(energy > 50 ? "NORMAL" : "ECO");\n',
  tests: [{ id: 'output', expectedStdout: 'NORMAL\n' }, ...extra],
});
const problemsOf = (changes) => findExerciseProblems(exercise({ ...colder, ...changes }));

test('accepts one test without data and a second test with replaced data', () => {
  for (const value of [authored, exercise(), exercise(colder)]) {
    assert.ok(isValid(value), JSON.stringify(isValid.errors));
    assert.deepEqual(findExerciseProblems(value), []);
  }
});

test('schema rejects malformed replacements', () => {
  const invalid = [[], [{ from: 'a' }], [{ from: '', to: 'b' }], [{ from: 'a\nb', to: 'c' }], [{ from: 'a', to: 'b\nc' }]];
  for (const replace of invalid) assert.equal(isValid(exercise({ ...colder, replace })), false, JSON.stringify(replace));
});

test('requires the replaced text exactly once in the starter code and the solution', () => {
  const missing = problemsOf({ replace: [{ from: 'int heat = 1;', to: 'int heat = 2;' }] });
  assert.equal(missing.length, 2);
  assert.match(missing[0], /starterCode, found 0/);
  assert.match(missing[1], /solution, found 0/);
  assert.match(problemsOf({ replace: [{ from: 'energy', to: 'heat' }] })[0], /solution, found 2/);
});

test('rejects sets that cannot catch a constant answer', () => {
  assert.match(problemsOf({ expectedStdout: 'NORMAL\n' })[0], /constant answer/);
  assert.match(problemsOf({ replace: undefined })[0], /repeats the first test/);
  assert.match(problemsOf({ replace: [{ from: 'int energy = 95;', to: 'int energy = 95;' }] })[0], /with itself/);
});

test('rejects duplicate ids, overlapping replacements and data in the first test', () => {
  assert.match(problemsOf({ id: 'output' })[0], /duplicate/);
  assert.match(problemsOf({ replace: [...colder.replace, { from: '95', to: '10' }] })[0], /overlaps/);
  assert.match(findExerciseProblems({ ...exercise(), tests: [colder] })[0], /unchanged/);
});
