import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import Ajv from 'ajv';

const root = process.cwd();
const contentRoot = path.join(root, 'content', 'courses', 'csharp', 'basic');
const schemaRoot = path.join(root, 'content', 'schemas');
const tracksRoot = path.join(root, 'content', 'tracks');
const ajv = new Ajv({ allErrors: true, strict: true });
const schemas = {
  course: JSON.parse(await readFile(path.join(schemaRoot, 'course.schema.json'), 'utf8')),
  lesson: JSON.parse(await readFile(path.join(schemaRoot, 'lesson.schema.json'), 'utf8')),
  exercise: JSON.parse(await readFile(path.join(schemaRoot, 'exercise.schema.json'), 'utf8')),
  track: JSON.parse(await readFile(path.join(schemaRoot, 'track.schema.json'), 'utf8')),
};
const validators = Object.fromEntries(Object.entries(schemas).map(([name, schema]) => [name, ajv.compile(schema)]));
const course = JSON.parse(await readFile(path.join(contentRoot, 'course.json'), 'utf8'));
const errors = [];
const lessons = [];
const exercises = [];
const tracks = [];

function validate(kind, value, file) {
  if (validators[kind](value)) return true;
  for (const issue of validators[kind].errors ?? []) {
    errors.push(`${path.relative(root, file)} ${issue.instancePath || '/'} ${issue.message}`);
  }
  return false;
}

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(fullPath);
      continue;
    }
    if (!entry.isFile() || !entry.name.endsWith('.json') || fullPath === path.join(contentRoot, 'course.json')) continue;
    let value;
    try {
      value = JSON.parse(await readFile(fullPath, 'utf8'));
    } catch (error) {
      errors.push(`${path.relative(root, fullPath)} invalid JSON: ${error.message}`);
      continue;
    }
    if (entry.name === 'lesson.json') {
      validate('lesson', value, fullPath);
      lessons.push({ value, file: fullPath });
    } else if (entry.name.startsWith('cs-ex-')) {
      validate('exercise', value, fullPath);
      exercises.push({ value, file: fullPath });
    } else {
      errors.push(`${path.relative(root, fullPath)} unexpected JSON file in v1 course package`);
    }
  }
}

validate('course', course, path.join(contentRoot, 'course.json'));
await walk(contentRoot);

const trackEntries = await readdir(tracksRoot, { withFileTypes: true }).catch(() => []);
const trackFiles = trackEntries.filter((entry) => entry.isFile() && entry.name.endsWith('.json'));
if (trackFiles.length === 0) errors.push('content/tracks must contain at least one Track manifest');
for (const entry of trackFiles) {
  const fullPath = path.join(tracksRoot, entry.name);
  let value;
  try {
    value = JSON.parse(await readFile(fullPath, 'utf8'));
  } catch (error) {
    errors.push(`${path.relative(root, fullPath)} invalid JSON: ${error.message}`);
    continue;
  }
  if (validate('track', value, fullPath)) tracks.push({ value, file: fullPath });
}

const lessonById = new Map();
const exerciseById = new Map();
const lessonSlugs = new Set();
for (const lesson of lessons) {
  if (lessonById.has(lesson.value.id)) errors.push(`duplicate lesson id: ${lesson.value.id}`);
  lessonById.set(lesson.value.id, lesson);
  const slugKey = `${lesson.value.locale}:${lesson.value.slug}`;
  if (lessonSlugs.has(slugKey)) errors.push(`duplicate lesson slug: ${slugKey}`);
  lessonSlugs.add(slugKey);
  const bodyPath = path.resolve(path.dirname(lesson.file), lesson.value.body);
  if (!bodyPath.startsWith(`${path.resolve(contentRoot)}${path.sep}`)) errors.push(`${lesson.value.id} body escapes its package directory`);
  else if (!(await stat(bodyPath).catch(() => null))?.isFile()) errors.push(`${lesson.value.id} body file is missing: ${lesson.value.body}`);
  if (lesson.value.courseId !== course.id) errors.push(`${lesson.value.id} references unknown course ${lesson.value.courseId}`);
}
for (const exercise of exercises) {
  if (exerciseById.has(exercise.value.id)) errors.push(`duplicate exercise id: ${exercise.value.id}`);
  exerciseById.set(exercise.value.id, exercise);
}

const listedLessonIds = [];
const moduleById = new Map();
for (const module of course.modules) {
  if (moduleById.has(module.id)) errors.push(`duplicate module id: ${module.id}`);
  moduleById.set(module.id, module);
  for (const id of module.lessonIds) {
    listedLessonIds.push(id);
    const lesson = lessonById.get(id);
    if (!lesson) errors.push(`module ${module.id} references missing lesson ${id}`);
    else if (lesson.value.moduleId !== module.id) errors.push(`${id} declares module ${lesson.value.moduleId}, expected ${module.id}`);
  }
}
for (const lesson of lessons) {
  const declaredCount = listedLessonIds.filter((id) => id === lesson.value.id).length;
  if (declaredCount !== 1) errors.push(`${lesson.value.id} must appear in exactly one course module (found ${declaredCount})`);
  for (const exerciseId of lesson.value.exerciseIds) {
    if (!exerciseById.has(exerciseId)) errors.push(`${lesson.value.id} references missing exercise ${exerciseId}`);
  }
  for (const prerequisite of lesson.value.prerequisites) {
    if (!lessonById.has(prerequisite)) errors.push(`${lesson.value.id} references missing prerequisite ${prerequisite}`);
  }
}
for (const exercise of exercises) {
  const owners = lessons.filter((lesson) => lesson.value.exerciseIds.includes(exercise.value.id));
  if (owners.length !== 1) errors.push(`${exercise.value.id} must belong to exactly one lesson (found ${owners.length})`);
}
const trackById = new Map();
for (const track of tracks) {
  if (trackById.has(track.value.id)) errors.push(`duplicate track id: ${track.value.id}`);
  trackById.set(track.value.id, track);
  for (const courseId of track.value.courseIds) {
    if (courseId !== course.id) errors.push(`track ${track.value.id} references unknown course ${courseId}`);
  }
}

const visiting = new Set();
const visited = new Set();
function visit(id) {
  if (visiting.has(id)) {
    errors.push(`prerequisite cycle includes ${id}`);
    return;
  }
  if (visited.has(id)) return;
  visiting.add(id);
  for (const dependency of lessonById.get(id)?.value.prerequisites ?? []) if (lessonById.has(dependency)) visit(dependency);
  visiting.delete(id);
  visited.add(id);
}
for (const id of lessonById.keys()) visit(id);

if (errors.length) {
  console.error(`Content validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`Validated content v1: ${tracks.length} tracks, 1 course, ${lessons.length} lessons, ${exercises.length} exercises; all references and body files resolve.`);
}
