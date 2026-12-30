// Rules for the data sets of an exercise that JSON Schema cannot express. See Docs/ADR-007-exercise-inputs.md.

import { checkTerminal } from '../../apps/web/src/practice/terminal/check.ts';
import { replay } from '../../apps/web/src/practice/terminal/shell.ts';
import { commandLines, simulate } from '../../apps/web/src/practice/simulation/simulate.ts';

const countOf = (text, part) => text.split(part).length - 1;

/** Returns the problems of a schema-valid exercise's tests, or an empty list. */
export function findExerciseProblems({ kind, language, terminal, tests, starterCode, solution, grid }) {
  const problems = [];
  const ids = tests.map((test) => test.id);
  if (new Set(ids).size !== ids.length) problems.push('has duplicate test ids');
  if (kind === 'Terminal') return [...problems, ...findTerminalProblems(terminal, tests, solution)];
  if (kind === 'WebPage') {
    // Only a browser can draw a page: e2e/web-pages.spec.ts checks the solution and the starter code.
    if (starterCode === solution) problems.push('starts with the solution');
    if (tests.some((test) => test.steps && test.width)) problems.push('has a goal with both "steps" and "width"');
    if (tests.some((test) => test.steps) && language === 'html' && !starterCode.includes('<script')) {
      problems.push('needs a <script> in the starter code: a page without scripts has no steps');
    }
    for (const { from } of tests.flatMap((test) => test.replace ?? [])) {
      if (![starterCode, solution].every((code) => code.includes(from))) problems.push(`has no "${from}" to replace`);
    }
    return problems;
  }

  tests.forEach(({ id, replace, setup, requests }, index) => {
    if (index === 0 && (replace || setup)) problems.push(`test ${id}: the first test must run the code unchanged`);
    if (index > 0 && !replace && !setup && (!requests || requests === tests[0].requests)) problems.push(`test ${id}: needs "replace" (SQL: "replace" or "setup", ASP.NET Core: "replace" or other "requests"), otherwise it repeats the first test`);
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

/** The solution must reach every goal without a mistake, and an untouched terminal must not pass. */
function findTerminalProblems(terminal, goals, solution) {
  const problems = [];
  const pids = (terminal.processes ?? []).map(({ pid }) => pid);
  if (new Set(pids).size !== pids.length) problems.push('has duplicate process ids');
  for (const path of [terminal.home, terminal.cwd]) {
    if (typeof terminal.files[path] === 'string') problems.push(`terminal: ${path} must be a folder`);
  }
  for (const path of Object.keys(terminal.files)) {
    const file = Object.keys(terminal.files).find((other) => terminal.files[other] !== null && path.startsWith(`${other}/`));
    if (file) problems.push(`terminal: ${path} is inside the file ${file}`);
  }
  const services = (terminal.services ?? []).map(({ name }) => name);
  if (new Set(services).size !== services.length) problems.push('has duplicate service names');
  for (const path of Object.keys(terminal.access ?? {})) {
    const known = [...Object.keys(terminal.files), terminal.home, terminal.cwd].some((other) => other === path || other.startsWith(`${path}/`));
    if (!known) problems.push(`terminal: access names a missing path ${path}`);
  }
  for (const { id, services: wanted } of goals) {
    for (const name of Object.keys(wanted ?? {})) if (!services.includes(name)) problems.push(`goal ${id}: unknown service ${name}`);
  }
  if (problems.length) return problems;
  const { prepare = [], ...bare } = terminal;
  for (const step of replay(bare, prepare.join('\n')).steps) {
    if (step.problem) problems.push(`prepare: "${step.command}" fails: ${step.stderr.trim()}`);
  }
  for (const step of replay(terminal, solution).steps) {
    // `first || second` is written for a first command that may fail.
    const recovered = step.code === 0 && step.command.includes('||');
    if (step.problem && !recovered) problems.push(`solution: "${step.command}" fails: ${step.stderr.trim()}`);
  }
  for (const test of checkTerminal('validate', terminal, goals, solution).tests) {
    if (!test.passed) problems.push(`goal ${test.name}: the solution does not reach it`);
  }
  if (checkTerminal('validate', terminal, goals, '').status === 'passed') problems.push('passes without a single command');
  return problems;
}
