// Rules for the data sets of an exercise that JSON Schema cannot express. See Docs/ADR-007-exercise-inputs.md.

const countOf = (text, part) => text.split(part).length - 1;

/** Returns the problems of a schema-valid exercise's tests, or an empty list. */
export function findExerciseProblems({ tests, starterCode, solution }) {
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
  return problems;
}
