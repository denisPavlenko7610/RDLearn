// Checks that every runnable program of the courses does what its lesson says. The caller gives the way to run each language.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Ajv from 'ajv';
import { checkOutput } from '../../apps/runner/src/workers/check.ts';
import { parsePredict } from '../../apps/web/src/learning/lessons/activities/light-steps.ts';
import { courseDirectories } from './courses.ts';
import { findExerciseProblems } from './exercise-tests.mjs';
import { readBlocks, readExamples } from './lesson-blocks.mjs';
import { applyToExercise, applyToLesson, readLessonLanguages } from './lesson-languages.ts';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const readJson = (path) => JSON.parse(read(path));
export const isValidExercise = new Ajv({ strict: true }).compile(readJson('../../content/schemas/exercise.schema.json'));

/** Every lesson of the courses with the folder that holds it. */
export function listLessons() {
  return courseDirectories.flatMap((directory) => {
    const root = `../../content/courses/${directory}/`;
    return readJson(`${root}course.json`).modules
      .flatMap((module) => module.lessonIds)
      .map((id) => ({ id, folder: `${root}${id}/` }));
  });
}

/** `executors` maps a language to `(source, {database, setup, query, stdin, requests}) => Execution`. */
export function createVerifier(executors) {
  const isKnown = (language) => Object.hasOwn(executors, language ?? '');

  async function check({ language, database, tests, stdin }, source) {
    return checkOutput(source, tests.map(({ id, ...rest }) => ({ name: id, ...rest })), (code, { setup, query, requests }) =>
      executors[language](code, { database, setup, query, stdin, requests }));
  }

  async function verifyExercise(exercise) {
    assert.ok(isValidExercise(exercise), `${exercise.id}: ${JSON.stringify(isValidExercise.errors)}`);
    assert.deepEqual(findExerciseProblems(exercise), [], exercise.id);
    const solved = await check(exercise, exercise.solution);
    assert.equal(solved.status, 'passed', `${exercise.id}: ${JSON.stringify(solved)}`);
    assert.notEqual((await check(exercise, exercise.starterCode)).status, 'passed', `${exercise.id}: the starter code passes`);
  }

  async function verifyLesson(id, markdown) {
    const blocks = readBlocks(markdown);
    const language = blocks.find((block) => block.flags.includes('run') && isKnown(block.language))?.language;
    if (!language) return;
    const database = blocks.find((block) => ['sql', 'postgres'].includes(block.language) && block.flags.includes('database'))?.source;
    const run = (source, requests) => executors[language](source, { database, requests });
    const outcomes = { run: 'completed', broken: 'compile-error', crash: 'runtime-error' };
    for (const { source, mode, expected, requests } of readExamples(markdown).filter((example) => example.language === language && example.mode !== 'endless')) {
      const result = await run(source, requests);
      assert.equal(result.outcome, outcomes[mode], `${id}: ${source}\n${result.stderr}`);
      if (expected !== undefined) assert.equal(result.fullStdout, expected, `${id}: ${source}`);
    }
    for (const block of blocks.filter((block) => block.language === 'predict')) {
      const predict = parsePredict(block.source);
      if (predict) assert.equal((await run(predict.code)).fullStdout, `${predict.answer}\n`, `${id}: ${predict.code}`);
    }
  }

  async function verifyCourseLesson({ id, folder }) {
    const markdown = read(`${folder}lesson.md`);
    const exercises = readJson(`${folder}lesson.json`).exerciseIds.map((exerciseId) => readJson(`${folder}${exerciseId}.json`));
    await verifyLesson(id, markdown);
    for (const exercise of exercises.filter(({ language }) => isKnown(language))) await verifyExercise(exercise);
    for (const [language, parts] of readLessonLanguages(new URL(folder, import.meta.url))) {
      if (!isKnown(language)) continue;
      await verifyLesson(`${id} in ${language}`, applyToLesson(markdown, exercises[0].language, language, parts));
      for (const exercise of exercises) await verifyExercise(applyToExercise(exercise, language, parts));
    }
  }

  return { verifyExercise, verifyLesson, verifyCourseLesson };
}
