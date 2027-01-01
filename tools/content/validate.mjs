import {existsSync} from 'node:fs';
import {readFile, readdir, stat} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import Ajv from 'ajv';
import {courseDirectories} from './courses.ts';
import {findExerciseProblems} from './exercise-tests.mjs';
import {createIdRegistry} from './id-registry.mjs';
import {readQuestionIds} from '../../apps/web/src/learning/lessons/activities/question-blocks.ts';
import {findCompareProblems, findLessonProblems, readBlocks} from './lesson-blocks.mjs';
import {assembleProject, readCourseLessons} from './project-files.mjs';
import {applyToExercise, applyToLesson, findLanguageProblems, readLessonLanguages} from './lesson-languages.ts';
import {findSnippetProblems} from './snippets.ts';

const root = process.cwd();
const coursesRoot = path.join(root, 'content', 'courses');
// Tests validate a fixture with the default course only.
const contentRoots = courseDirectories.map((directory) => path.join(coursesRoot, directory)).filter((directory) => existsSync(directory));
const articlesRoot = path.join(root, 'content', 'articles');
const schemaRoot = path.join(root, 'content', 'schemas');
const tracksRoot = path.join(root, 'content', 'tracks');
const ajv = new Ajv({allErrors: true, strict: true});
const schemas = {
    course: JSON.parse(await readFile(path.join(schemaRoot, 'course.schema.json'), 'utf8')),
    lesson: JSON.parse(await readFile(path.join(schemaRoot, 'lesson.schema.json'), 'utf8')),
    exercise: JSON.parse(await readFile(path.join(schemaRoot, 'exercise.schema.json'), 'utf8')),
    track: JSON.parse(await readFile(path.join(schemaRoot, 'track.schema.json'), 'utf8')),
    snippets: JSON.parse(await readFile(path.join(schemaRoot, 'snippets.schema.json'), 'utf8')),
    article: JSON.parse(await readFile(path.join(schemaRoot, 'article.schema.json'), 'utf8')),
};
const validators = Object.fromEntries(Object.entries(schemas).map(([name, schema]) => [name, ajv.compile(schema)]));
const courses = [];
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

async function walk(directory, contentRoot) {
    const entries = await readdir(directory, {withFileTypes: true});
    for (const entry of entries) {
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            await walk(fullPath, contentRoot);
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
            lessons.push({value, file: fullPath, contentRoot});
        } else if (/-ex-\d+\.json$/.test(entry.name)) {
            if (validate('exercise', value, fullPath)) {
                for (const problem of findExerciseProblems(value)) errors.push(`${value.id} ${problem}`);
            }
            exercises.push({value, file: fullPath});
        } else if (fullPath === path.join(contentRoot, 'snippets.json')) {
            if (validate('snippets', value, fullPath)) snippets.push({value, file: fullPath});
        } else {
            errors.push(`${path.relative(root, fullPath)} unexpected JSON file in v1 course package`);
        }
    }
}

for (const contentRoot of contentRoots) {
    const file = path.join(contentRoot, 'course.json');
    const course = JSON.parse(await readFile(file, 'utf8'));
    validate('course', course, file);
    courses.push({value: course, file});
    await walk(contentRoot, contentRoot);
}
const courseIds = new Set(courses.map(({value}) => value.id));

const trackEntries = await readdir(tracksRoot, {withFileTypes: true}).catch(() => []);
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
    if (validate('track', value, fullPath)) tracks.push({value, file: fullPath});
}

const articleEntries = await readdir(articlesRoot, {withFileTypes: true}).catch(() => []);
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
    articles.push({value, file: fullPath});
    const bodyPath = path.resolve(articleDirectory, value.body);
    if (!bodyPath.startsWith(`${path.resolve(articlesRoot)}${path.sep}`)) {
        errors.push(`${value.id} article body escapes its directory`);
    } else if (!(await stat(bodyPath).catch(() => null))?.isFile()) {
        errors.push(`${value.id} article body file is missing: ${value.body}`);
    } else {
        const blocks = readBlocks(await readFile(bodyPath, 'utf8'));
        for (const problem of findCompareProblems(blocks)) errors.push(`${value.id} ${problem}`);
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

for (const {value, file} of courses) registerId('course', value.id, file);
for (const lesson of lessons) {
    registerId('lesson', lesson.value.id, lesson.file);
    lessonById.set(lesson.value.id, lesson);
    const slugKey = `${lesson.value.locale}:${lesson.value.slug}`;
    if (lessonSlugs.has(slugKey)) errors.push(`duplicate lesson slug: ${slugKey}`);
    lessonSlugs.add(slugKey);
    const bodyPath = path.resolve(path.dirname(lesson.file), lesson.value.body);
    if (!bodyPath.startsWith(`${path.resolve(lesson.contentRoot)}${path.sep}`)) errors.push(`${lesson.value.id} body escapes its package directory`);
    else if (!(await stat(bodyPath).catch(() => null))?.isFile()) errors.push(`${lesson.value.id} body file is missing: ${lesson.value.body}`);
    else {
        const markdown = await readFile(bodyPath, 'utf8');
        for (const problem of findLessonProblems(markdown, lesson.value.status, {runnable: !['godot-basics', 'unity-core', 'command-line', 'git', 'network-basics', 'os-basics', 'docker'].includes(lesson.value.courseId)})) errors.push(`${lesson.value.id} ${problem}`);
        for (const id of readQuestionIds(markdown)) registerId('question', id, bodyPath);
    }
    const owner = courses.find(({file}) => path.dirname(file) === lesson.contentRoot);
    if (lesson.value.courseId !== owner.value.id) errors.push(`${lesson.value.id} references unknown course ${lesson.value.courseId}`);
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
for (const {value: course, file: courseFile} of courses) {
    for (const module of course.modules) {
        registerId('module', module.id, courseFile);
        for (const id of module.lessonIds) {
            listedLessonIds.push(id);
            const lesson = lessonById.get(id);
            if (!lesson) errors.push(`module ${module.id} references missing lesson ${id}`);
            else if (lesson.value.moduleId !== module.id) errors.push(`${id} declares module ${lesson.value.moduleId}, expected ${module.id}`);
        }
    }
}
for (const {value: course, file} of courses) {
    if (!course.id.endsWith('-project')) continue;
    errors.push(...assembleProject(readCourseLessons(path.dirname(file))).errors);
}
for (const lesson of lessons) {
    const declaredCount = listedLessonIds.filter((id) => id === lesson.value.id).length;
    if (declaredCount !== 1) errors.push(`${lesson.value.id} must appear in exactly one course module (found ${declaredCount})`);
    for (const exerciseId of lesson.value.exerciseIds) {
        const exercise = exerciseById.get(exerciseId);
        if (!exercise) errors.push(`${lesson.value.id} references missing exercise ${exerciseId}`);
        else if (['review', 'published'].includes(lesson.value.status) && !exercise.value.purpose) {
            errors.push(`${exerciseId} needs "purpose": one line about why the exercise is worth doing`);
        }
    }
    for (const id of lesson.value.relatedLessonIds ?? []) {
        if (id === lesson.value.id) errors.push(`${id} cannot recommend itself`);
        else if (!lessonById.has(id)) errors.push(`${lesson.value.id} references unknown related lesson ${id}`);
    }
    const deeper = lesson.value.deeperLessonId;
    if (deeper !== undefined) {
        const topic = lessonById.get(deeper);
        if (!['review', 'published'].includes(topic?.value.status) || !topic.value.question) {
            errors.push(`${lesson.value.id} leads to ${deeper}, which is not a published topic with a question`);
        }
    }
    for (const prerequisite of lesson.value.prerequisites) {
        if (!lessonById.has(prerequisite)) errors.push(`${lesson.value.id} references missing prerequisite ${prerequisite}`);
    }
}
for (const exercise of exercises) {
    const owners = lessons.filter((lesson) => lesson.value.exerciseIds.includes(exercise.value.id));
    if (owners.length !== 1) errors.push(`${exercise.value.id} must belong to exactly one lesson (found ${owners.length})`);
}
for (const lesson of lessons) {
    const folder = pathToFileURL(path.dirname(lesson.file) + path.sep);
    const languages = readLessonLanguages(folder);
    if (languages.size === 0) continue;
    const linked = lesson.value.exerciseIds.map((id) => exerciseById.get(id)?.value).filter(Boolean);
    const markdown = await readFile(new URL('lesson.md', folder), 'utf8');
    for (const [language, parts] of languages) {
        for (const problem of findLanguageProblems(markdown, linked[0].language, language, parts, linked)) {
            errors.push(`${lesson.value.id}/${language}.txt ${problem}`);
        }
        for (const exercise of linked) {
            for (const problem of findExerciseProblems(applyToExercise(exercise, language, parts))) errors.push(`${exercise.id} in ${language} ${problem}`);
        }
        for (const problem of findLessonProblems(applyToLesson(markdown, linked[0].language, language, parts), lesson.value.status)) {
            errors.push(`${lesson.value.id} in ${language} ${problem}`);
        }
    }
}
const programSpeakers = new Map();
for (const {value: {id, request}} of exercises) {
    if (!request) continue;
    // The same program in another language or on another level stays with its character.
    const speaker = programSpeakers.get(request.programId) ?? request.speaker;
    if (speaker !== request.speaker) errors.push(`${id}: program ${request.programId} belongs to ${speaker}, not ${request.speaker}`);
    programSpeakers.set(request.programId, speaker);
}
for (const lesson of lessons) {
    const linked = lesson.value.exerciseIds.map((id) => exerciseById.get(id)?.value).filter(Boolean);
    if (linked.length > 0 && linked.every(({request}) => request)) errors.push(`${lesson.value.id} needs an exercise that is not a request`);
    const firstRequest = linked.findIndex(({request}) => request);
    if (firstRequest >= 0 && linked.slice(firstRequest).some(({request}) => !request)) {
        errors.push(`${lesson.value.id} must list requests after the required exercises`);
    }
}
if (snippets.length === 0) errors.push('snippets.json is missing or invalid');
for (const {value, file} of snippets) {
    if (!courseIds.has(value.courseId)) errors.push(`snippets reference unknown course ${value.courseId}`);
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
const levelledModules = new Map();
for (const ladder of JSON.parse(await readFile(path.join(root, 'content', 'levels.json'), 'utf8').catch(() => '[]'))) {
    for (const {title, courseId, modules} of ladder.levels) {
        if (courseId === undefined) continue;
        const course = courses.find(({value}) => value.id === courseId)?.value;
        if (!course) {
            errors.push(`levels.json: ${ladder.id} / ${title} references unknown course ${courseId}`);
            continue;
        }
        const levelled = levelledModules.get(courseId) ?? new Set();
        levelledModules.set(courseId, levelled);
        for (const moduleId of modules ?? course.modules.map(({id}) => id)) {
            if (!course.modules.some(({id}) => id === moduleId)) errors.push(`levels.json: ${courseId} has no module ${moduleId}`);
            if (levelled.has(moduleId)) errors.push(`levels.json: module ${moduleId} of ${courseId} is in two levels`);
            levelled.add(moduleId);
        }
    }
}
for (const {value: {id, modules}} of courses) {
    for (const module of modules) {
        if (levelledModules.size > 0 && !levelledModules.get(id)?.has(module.id)) errors.push(`levels.json: module ${module.id} of ${id} has no level`);
    }
}
const plannedCourses = JSON.parse(await readFile(path.join(root, 'content', 'planned-courses.json'), 'utf8'));
for (const track of tracks) {
    registerId('track', track.value.id, track.file);
    const nodes = track.value.courses;
    for (const courseId of track.value.courseIds ?? nodes.map(node => node.courseId)) {
        if (!courseIds.has(courseId) && !(nodes && Object.hasOwn(plannedCourses, courseId))) {
            errors.push(`track ${track.value.id} references unknown course ${courseId}`);
        }
    }
    if (!nodes) continue;
    const byId = new Map(nodes.map(node => [node.courseId, node]));
    if (byId.size !== nodes.length) errors.push(`track ${track.value.id} repeats a course`);
    const choices = track.value.choices ?? [];
    const branchIds = new Set(choices.flatMap(({options}) => options.map(({id}) => id)));
    const optionsOf = node => (node.branch === undefined ? undefined : [node.branch].flat());
    if (branchIds.size !== choices.flatMap(({options}) => options).length) errors.push(`track ${track.value.id} repeats an option`);
    const emptyBranches = new Set(branchIds);
    for (const node of nodes) {
        for (const branch of optionsOf(node) ?? []) {
            if (!branchIds.has(branch)) errors.push(`track ${track.value.id}: unknown branch ${branch} for ${node.courseId}`);
            emptyBranches.delete(branch);
        }
        const levels = node.moduleLevels;
        if (levels?.junior.some(number => levels.middle.includes(number))) {
            errors.push(`track ${track.value.id}: overlapping module levels for ${node.courseId}`);
        }
        for (const dependency of node.prerequisiteCourseIds) {
            const prerequisite = byId.get(dependency);
            // A course after the choice may not wait for a branch that the learner did not take.
            const needed = prerequisite && optionsOf(prerequisite);
            const otherBranch = needed && !(optionsOf(node)?.every(branch => needed.includes(branch)) ?? false);
            if (!prerequisite || otherBranch || (node.required && !prerequisite.required)) {
                errors.push(`track ${track.value.id}: invalid prerequisite ${dependency} for ${node.courseId}`);
            }
        }
    }
    if (emptyBranches.size > 0) errors.push(`track ${track.value.id}: branch without courses: ${[...emptyBranches].join(', ')}`);
    const settled = new Set();
    const active = new Set();

    function visitCourse(id) {
        if (settled.has(id) || !byId.has(id)) return;
        if (active.has(id)) {
            errors.push(`track ${track.value.id}: cycle at ${id}`);
            return;
        }
        active.add(id);
        for (const dependency of byId.get(id).prerequisiteCourseIds) visitCourse(dependency);
        active.delete(id);
        settled.add(id);
    }

    for (const id of byId.keys()) visitCourse(id);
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
    console.log(`Validated content v1: ${tracks.length} tracks, ${courses.length} courses, ${lessons.length} lessons, ${exercises.length} exercises, ${snippets[0].value.snippets.length} code blocks, ${articles.length} articles; all references and body files resolve.`);
}