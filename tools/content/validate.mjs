import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import Ajv from 'ajv';
import { findExerciseProblems } from './exercise-tests.mjs';
import { createIdRegistry } from './id-registry.mjs';
import { findLessonProblems } from './lesson-blocks.mjs';
import { findSnippetProblems } from './snippets.ts';

const root = process.cwd();
const contentRoot = path.join(root, 'content', 'courses', 'csharp', 'basic');
const articlesRoot = path.join(root, 'content', 'articles');
const schemaRoot = path.join(root, 'content', 'schemas');
const tracksRoot = path.join(root, 'content', 'tracks');
const ajv = new Ajv({ allErrors: true, strict: true });
const schemas = {
  course: JSON.parse(await readFile(path.join(schemaRoot, 'course.schema.json'), 'utf8')),
  lesson: JSON.parse(await readFile(path.join(schemaRoot, 'lesson.schema.json'), 'utf8')),
  exercise: JSON.parse(await readFile(path.join(schemaRoot, 'exercise.schema.json'), 'utf8')),
  track: JSON.parse(await readFile(path.join(schemaRoot, 'track.schema.json'), 'utf8')),
  snippets: JSON.parse(await readFile(path.join(schemaRoot, 'snippets.schema.json'), 'utf8')),
  article: JSON.parse(await readFile(path.join(schemaRoot, 'article.schema.json'), 'utf8')),
};
const validators = Object.fromEntries(Object.entries(schemas).map(([name, schema]) => [name, ajv.compile(schema)]));
const course = JSON.parse(await readFile(path.join(contentRoot, 'course.json'), 'utf8'));
const errors = [];
const lessons = [];
const exercises = [];
const tracks = [];
const articles = [];
const snippets = [];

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
      if (validate('exercise', value, fullPath)) {
        for (const problem of findExerciseProblems(value)) errors.push(`${value.id} ${problem}`);
      }
      exercises.push({ value, file: fullPath });
    } else if (fullPath === path.join(contentRoot, 'snippets.json')) {
      if (validate('snippets', value, fullPath)) snippets.push({ value, file: fullPath });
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

const articleEntries = await readdir(articlesRoot, { withFileTypes: true }).catch(() => []);
const articleDirectories = articleEntries.filter((entry) => entry.isDirectory());
if (articleDirectories.length === 0) errors.push('content/articles must contain at least one Article manifest');
for (const entry of articleDirectories) {
  const articleDirectory = path.join(articlesRoot, entry.name);
  const fullPath = path.join(articleDirectory, 'article.json');
  let value;
  try {
    value = JSON.parse(await readFile(fullPath, 'utf8'));
  } catch (error) {
    errors.push(`${path.relative(root, fullPath)} invalid or missing JSON: ${error.message}`);
    continue;
  }
  if (!validate('article', value, fullPath)) continue;
  articles.push({ value, file: fullPath });
  const bodyPath = path.resolve(articleDirectory, value.body);
  if (!bodyPath.startsWith(`${path.resolve(articlesRoot)}${path.sep}`)) {
    errors.push(`${value.id} article body escapes its directory`);
  } else if (!(await stat(bodyPath).catch(() => null))?.isFile()) {
    errors.push(`${value.id} article body file is missing: ${value.body}`);
  }
}

const lessonById = new Map();
const exerciseById = new Map();
const lessonSlugs = new Set();
const articleById = new Map();
const articleSlugs = new Set();
const idRegistry = createIdRegistry();
function registerId(kind, id, file) {
  const problem = idRegistry.register(kind, id, path.relative(root, file).replaceAll(path.sep, '/'));
  if (problem) errors.push(problem);
}
const courseFile = path.join(contentRoot, 'course.json');
registerId('course', course.id, courseFile);
for (const lesson of lessons) {
  registerId('lesson', lesson.value.id, lesson.file);
  lessonById.set(lesson.value.id, lesson);
  const slugKey = `${lesson.value.locale}:${lesson.value.slug}`;
  if (lessonSlugs.has(slugKey)) errors.push(`duplicate lesson slug: ${slugKey}`);
  lessonSlugs.add(slugKey);
  const bodyPath = path.resolve(path.dirname(lesson.file), lesson.value.body);
  if (!bodyPath.startsWith(`${path.resolve(contentRoot)}${path.sep}`)) errors.push(`${lesson.value.id} body escapes its package directory`);
  else if (!(await stat(bodyPath).catch(() => null))?.isFile()) errors.push(`${lesson.value.id} body file is missing: ${lesson.value.body}`);
  else for (const problem of findLessonProblems(await readFile(bodyPath, 'utf8'), lesson.value.status)) errors.push(`${lesson.value.id} ${problem}`);
  if (lesson.value.courseId !== course.id) errors.push(`${lesson.value.id} references unknown course ${lesson.value.courseId}`);
}
for (const article of articles) {
  registerId('article', article.value.id, article.file);
  articleById.set(article.value.id, article);
  const slugKey = `${article.value.locale}:${article.value.slug}`;
  if (articleSlugs.has(slugKey)) errors.push(`duplicate article slug: ${slugKey}`);
  articleSlugs.add(slugKey);
}
for (const article of articles) {
  for (const relatedId of article.value.relatedIds) {
    if (relatedId === article.value.id) {
      errors.push(`article ${article.value.id} cannot reference itself`);
    } else if (!articleById.has(relatedId) && !lessonById.has(relatedId)) {
      errors.push(`article ${article.value.id} references unknown related content ${relatedId}`);
    }
  }
  for (const prerequisite of article.value.prerequisites ?? []) {
    if (!articleById.has(prerequisite)) {
      errors.push(
        `article ${article.value.id} references unknown prerequisite ${prerequisite}`,
      );
    }
  }
}
for (const exercise of exercises) {
  registerId('exercise', exercise.value.id, exercise.file);
  exerciseById.set(exercise.value.id, exercise);
}

const listedLessonIds = [];
for (const module of course.modules) {
  registerId('module', module.id, courseFile);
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
if (snippets.length === 0) errors.push('snippets.json is missing or invalid');
for (const { value, file } of snippets) {
  if (value.courseId !== course.id) errors.push(`snippets reference unknown course ${value.courseId}`);
  let previousLesson = -1;
  for (const snippet of value.snippets) {
    registerId('snippet', snippet.id, file);
    for (const problem of findSnippetProblems(snippet)) errors.push(`${snippet.id} ${problem}`);
    const lessonIndex = listedLessonIds.indexOf(snippet.lessonId);
    if (lessonIndex < 0) errors.push(`${snippet.id} references missing lesson ${snippet.lessonId}`);
    else if (lessonIndex < previousLesson) errors.push(`${snippet.id} must follow the order of lessons`);
    previousLesson = Math.max(previousLesson, lessonIndex);
  }
}
for (const track of tracks) {
  registerId('track', track.value.id, track.file);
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

const visitingArticles = new Set();
const visitedArticles = new Set();
function visitArticle(id) {
  if (visitingArticles.has(id)) {
    errors.push(`article prerequisite cycle includes ${id}`);
    return;
  }
  if (visitedArticles.has(id)) return;
  visitingArticles.add(id);
  for (const dependency of articleById.get(id)?.value.prerequisites ?? []) {
    if (articleById.has(dependency)) visitArticle(dependency);
  }
  visitingArticles.delete(id);
  visitedArticles.add(id);
}
for (const id of articleById.keys()) visitArticle(id);

if (errors.length) {
  console.error(`Content validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`Validated content v1: ${tracks.length} tracks, 1 course, ${lessons.length} lessons, ${exercises.length} exercises, ${snippets[0].value.snippets.length} code blocks, ${articles.length} articles; all references and body files resolve.`);
}
