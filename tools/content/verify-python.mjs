// Runs every example, predicted output and solution of the Python courses with the local CPython.
// C# courses are checked by verify-lesson-examples and verify-dotnet.
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import Ajv from 'ajv';
import { courseDirectories, pythonCourseDirectories } from './courses.ts';
import { applyToExercise, applyToLesson, readLessonLanguages } from './lesson-languages.ts';
import { pathToFileURL } from 'node:url';
import { replaceInputs } from '../../apps/runner/src/workers/test-inputs.ts';
import { readQuestionIds } from '../../apps/web/src/learning/lessons/activities/question-blocks.ts';
import { parsePredict } from '../../apps/web/src/learning/lessons/activities/light-steps.ts';
import { findExerciseProblems } from './exercise-tests.mjs';
import { findLessonProblems, readBlocks } from './lesson-blocks.mjs';

const run = promisify(execFile);
const courses = pythonCourseDirectories;
const ajv = new Ajv({ allErrors: true, strict: true });
const schema = async (name) => ajv.compile(JSON.parse(await readFile(`content/schemas/${name}.schema.json`, 'utf8')));
const validators = { course: await schema('course'), lesson: await schema('lesson'), exercise: await schema('exercise') };
const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));
const temporary = await mkdtemp(path.join(os.tmpdir(), 'rdlearn-python-'));
const errors = [];
const questionIds = new Set();
const programs = [];

function validate(kind, value, name) {
  if (!validators[kind](value)) errors.push(`${name} ${ajv.errorsText(validators[kind].errors)}`);
}

function addPrograms(lessonId, markdown) {
  const language = 'python';
  const blocks = readBlocks(markdown);
  // A course may hold lessons in SQL, FastAPI or pandas: test:content runs those.
  if (blocks.find((block) => block.flags.includes('run'))?.language !== language) return;
  blocks.forEach((block, index) => {
    const name = `${lessonId} block ${index + 1}`;
    if (block.language === language && block.flags.includes('run')) {
      const next = blocks[index + 1];
      const mode = ['broken', 'crash'].find((flag) => block.flags.includes(flag)) ?? 'run';
      programs.push({ name, language, mode, source: block.source, expected: next?.flags.includes('output') ? next.source : undefined });
    }
    if (block.language === 'predict') {
      const predict = parsePredict(block.source);
      if (predict) programs.push({ name, language, mode: 'run', source: predict.code, expected: `${predict.answer}\n` });
    }
  });
}

function addExercise(exercise) {
  if (exercise.language !== 'python') return;
  for (const test of exercise.tests) {
    const source = replaceInputs(exercise.solution, test.replace ?? []);
    programs.push({ name: `${exercise.id}/${test.id}`, language: exercise.language, mode: 'run', source, expected: test.expectedStdout });
  }
  // The starter code must not pass the check by itself.
  programs.push({ name: `${exercise.id}/starter`, language: exercise.language, mode: 'starter', source: exercise.starterCode, expected: exercise.tests[0].expectedStdout });
}

for (const course of courses) {
  const root = path.join('content', 'courses', course);
  const manifest = await readJson(path.join(root, 'course.json'));
  validate('course', manifest, course);
  for (const lessonId of manifest.modules.flatMap((module) => module.lessonIds)) {
    const directory = path.join(root, lessonId);
    const lesson = await readJson(path.join(directory, 'lesson.json'));
    validate('lesson', lesson, lessonId);
    const markdown = (await readFile(path.join(directory, 'lesson.md'), 'utf8')).replace(/\r\n/g, '\n');
    for (const problem of findLessonProblems(markdown, lesson.status)) errors.push(`${lessonId} ${problem}`);
    for (const id of readQuestionIds(markdown)) {
      if (questionIds.has(id)) errors.push(`duplicate question ${id}`);
      questionIds.add(id);
    }
    addPrograms(lessonId, markdown);
    for (const exerciseId of lesson.exerciseIds) {
      const exercise = await readJson(path.join(directory, `${exerciseId}.json`));
      validate('exercise', exercise, exerciseId);
      for (const problem of findExerciseProblems(exercise)) errors.push(`${exerciseId} ${problem}`);
      addExercise(exercise);
    }
  }
}

// Lessons of other languages that also have a Python version.
for (const course of courseDirectories) {
  const root = path.join('content', 'courses', course);
  const manifest = await readJson(path.join(root, 'course.json'));
  for (const lessonId of manifest.modules.flatMap((module) => module.lessonIds)) {
    const directory = path.join(root, lessonId);
    const parts = readLessonLanguages(pathToFileURL(directory + path.sep)).get('python');
    if (!parts) continue;
    const exercises = await Promise.all((await readJson(path.join(directory, 'lesson.json'))).exerciseIds.map((id) => readJson(path.join(directory, `${id}.json`))));
    addPrograms(`${lessonId} in Python`, applyToLesson(await readFile(path.join(directory, 'lesson.md'), 'utf8'), exercises[0].language, 'python', parts));
    exercises.forEach((exercise) => addExercise(applyToExercise(exercise, 'python', parts)));
  }
}

async function execute(source, directory) {
  await mkdir(directory);
  await writeFile(path.join(directory, 'main.py'), source);
  return run(process.env.RDLEARN_PYTHON ?? 'python', ['-I', 'main.py'], { cwd: directory });
}

async function verify(program, index) {
  let stdout = '';
  let failed = false;
  try {
    // Python -I ignores PYTHONIOENCODING, so UTF-8 is forced inside the program.
    const source = program.mode !== 'broken' ? `import sys\nsys.stdout.reconfigure(encoding="utf-8")\n${program.source}` : program.source;
    ({ stdout } = await execute(source, path.join(temporary, String(index))));
  } catch (error) {
    failed = true;
    stdout = `${error.stdout ?? ''}${error.stderr ?? error.message}`;
  }
  const output = stdout.replace(/\r\n/g, '\n');
  const passed = program.mode === 'run' ? !failed && output === program.expected
    : program.mode === 'starter' ? failed || output !== program.expected
      : failed;
  if (!passed) errors.push(`${program.name} (${program.mode}) expected ${JSON.stringify(program.expected)}, got ${JSON.stringify(output.slice(0, 600))}`);
}

try {
  for (let offset = 0; offset < programs.length; offset += 6) {
    await Promise.all(programs.slice(offset, offset + 6).map((program, index) => verify(program, offset + index)));
  }
} finally {
  await rm(temporary, { recursive: true, force: true });
}

for (const error of errors) console.error(`- ${error}`);
console.log(`Python courses: ${programs.length} programs run, ${errors.length} problem(s).`);
if (errors.length) process.exitCode = 1;
