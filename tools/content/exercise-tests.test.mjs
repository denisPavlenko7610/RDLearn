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

test('sends requests to a server and nowhere else', () => {
  const server = readJson('courses/aspnet/basics/asp-lesson-001/asp-ex-001.json');
  assert.ok(isValid(server), JSON.stringify(isValid.errors));
  assert.deepEqual(findExerciseProblems(server), []);
  assert.equal(isValid({ ...server, tests: server.tests.map(({ requests, ...rest }) => rest) }), false);
  assert.equal(isValid({ ...authored, tests: server.tests }), false);
});

test('requires a grid only for visual simulations', () => {
  assert.equal(isValid({ ...authored, kind: 'VisualSimulation', grid: ['R#'] }), true);
  assert.equal(isValid({ ...authored, kind: 'VisualSimulation' }), false);
  assert.equal(isValid({ ...authored, grid: ['R#'] }), false);
});

test('allows replay input only for C# console exercises', () => {
  assert.equal(isValid({ ...authored, inputMode: 'replay' }), true);
  assert.equal(isValid({ ...authored, inputMode: 'replay', language: 'python' }), false);
  assert.equal(isValid({ ...authored, inputMode: 'replay', kind: 'VisualSimulation', grid: ['R#'] }), false);
  assert.equal(isValid({ ...authored, inputMode: 'stream' }), false);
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

test('simulation stops on walls, unknown commands and repeated pickups', async () => {
  const { commandLines, simulate } = await import('../../apps/web/src/practice/simulation/simulate.ts');
  const success = simulate(['R#', '.*'], commandLines('DOWN\r\nRIGHT\r\nTAKE\r\n'));
  assert.equal(success.completed, true);
  assert.equal(success.frames.at(-1).collected, 1);
  assert.deepEqual(simulate(['R#', '.*'], ['RIGHT']).error, { line: 1, kind: 'wall' });
  assert.deepEqual(simulate(['R*'], ['UP']).error, { line: 1, kind: 'wall' });
  assert.deepEqual(simulate(['R*'], ['RIGHT', 'WAIT']).error, { line: 2, kind: 'unknown' });
  assert.deepEqual(simulate(['R*'], ['RIGHT', 'TAKE', 'TAKE']).error, { line: 3, kind: 'empty' });
  assert.equal(simulate(['R*'], ['RIGHT']).completed, false);
});

test('validates each route against the grid for its test', () => {
  const exercise = readJson('courses/csharp/basic/cs-lesson-013/cs-ex-046.json');
  assert.ok(isValid(exercise), JSON.stringify(isValid.errors));
  assert.deepEqual(findExerciseProblems(exercise), []);

  const [straight, turn, wall] = exercise.tests;
  assert.match(findExerciseProblems({
    ...exercise,
    tests: [straight, { ...turn, grid: wall.grid }, wall],
  })[0], /test turn: expected commands/);
  assert.match(findExerciseProblems({
    ...exercise,
    tests: [{ ...straight, grid: exercise.grid }, turn, wall],
  })[0], /a grid override requires a simulation and an additional test/);
});

test('checks a terminal exercise by its goals', () => {
  const terminal = readJson('courses/foundations/command-line/cli-lesson-001/cli-ex-002.json');
  assert.ok(isValid(terminal), JSON.stringify(isValid.errors));
  assert.deepEqual(findExerciseProblems(terminal), []);
  assert.match(findExerciseProblems({ ...terminal, solution: 'ls' }).join(), /goal goal-2: the solution does not reach it/);
  assert.match(findExerciseProblems({ ...terminal, solution: 'ls\ncat nte.txt\ncat note.txt' }).join(), /No such file/);
  assert.deepEqual(findExerciseProblems({ ...terminal, solution: 'ls\ncat nte.txt || cat note.txt' }), []);
  const idle = [{ id: 'here', title: 'Здесь', cwd: terminal.terminal.cwd }];
  assert.match(findExerciseProblems({ ...terminal, tests: idle }).join(), /without a single command/);
  assert.equal(isValid({ ...terminal, terminal: undefined }), false);
  assert.equal(isValid({ ...terminal, language: 'csharp' }), false);
  assert.equal(isValid({ ...terminal, tests: [{ id: 'empty', title: 'Пусто' }] }), false);
  assert.equal(isValid({ ...terminal, tests: authored.tests }), false);
  assert.equal(isValid({ ...authored, tests: terminal.tests }), false);
  assert.equal(isValid({ ...authored, language: 'shell' }), false);
});
