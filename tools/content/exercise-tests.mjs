// Rules for the data sets of an exercise that JSON Schema cannot express. See Docs/ADR-007-exercise-inputs.md.

import { commandLines, simulate } from '../../apps/web/src/practice/simulation/simulate.ts';

const countOf = (text, part) => text.split(part).length - 1;

/** Returns the problems of a schema-valid exercise's tests, or an empty list. */
export function findExerciseProblems({ tests, starterCode, solution, grid }) {
  const problems = [];
  const ids = tests.map((test) => test.id);
  if (new Set(ids).size !== ids.length) problems.push('has duplicate test ids');

  tests.forEach(({ id, replace }, index) => {
    if (index === 0 && replace) problems.push(`test ${id}: the first test must run the code unchanged`);
    if (index > 0 && !replace) problems.push(`test ${id}: needs "replace", otherwise it repeats the first test`);
    (replace ?? []).forEach(({ from, to }, position) => {
      if (from === to) problems.push(`test ${id}: "${from}" is replaced with itself`);
      for (const [name, code] of Object.entries({ starterCode, solution })) {
        const count = countOf(code, from);
        if (count !== 1) problems.push(`test ${id}: "${from}" must occur once in ${name}, found ${count}`);
      }
      if (replace.some((other, otherPosition) => otherPosition !== position && other.from.includes(from))) {
        problems.push(`test ${id}: "${from}" overlaps another replacement`);
      }
    });
  });

  if (tests.length > 1 && tests.every((test) => test.expectedStdout === tests[0].expectedStdout)) {
    problems.push('expects the same output from every test, so a constant answer passes');
  }
  for (const [index, test] of tests.entries()) {
    if (test.grid && (!grid || index === 0)) {
      problems.push(`test ${test.id}: a grid override requires a simulation and an additional test`);
      continue;
    }
    const map = test.grid ?? grid;
    if (!map) continue;
    const cells = map.join('');
    if (map.some((row) => row.length !== map[0].length) || countOf(cells, 'R') !== 1 || !cells.includes('*')) {
      problems.push(`test ${test.id}: grid must be rectangular and contain exactly one robot and at least one part`);
    } else if (!simulate(map, commandLines(test.expectedStdout)).completed) {
      problems.push(`test ${test.id}: expected commands must collect all parts without errors`);
    }
  }
  return problems;
}
