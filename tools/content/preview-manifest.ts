import {readFileSync} from 'node:fs';
import type {Plugin} from 'vite';

const root = new URL('../../content/courses/csharp/basic/', import.meta.url);
const lessonRoot = new URL('cs-lesson-001/', root);

function generateAssets() {
    const course = JSON.parse(readFileSync(new URL('course.json', root), 'utf8'));
    const lesson = JSON.parse(readFileSync(new URL('lesson.json', lessonRoot), 'utf8'));
    const module = course.modules.find((item: {id: string; lessonIds: string[]}) =>
        item.id === lesson.moduleId && item.lessonIds.includes(lesson.id));
    if (lesson.courseId !== course.id || !module) throw new Error('Invalid preview lesson reference.');

    const assets = new Map<string, string>();
    const summary = {
        id: course.id, title: course.title, availability: 'preview',
        description: 'Первый вывод, переменные, условия, циклы, методы и классы на C#.',
    };
    const exercises = (lesson.exerciseIds as string[]).map(id => {
        const exercise = JSON.parse(readFileSync(new URL(id + '.json', lessonRoot), 'utf8'));
        if (exercise.id !== id || exercise.language !== 'csharp' ||
            exercise.kind !== 'ConsoleOutput' || !exercise.tests.length) {
            throw new Error('Unsupported preview exercise: ' + id);
        }
        const {title, revision, statement, starterCode, tests, hints, difficulty} = exercise;
        assets.set('content/exercises/' + id + '.json', JSON.stringify({
            id, title, revision, statement, starterCode, tests, hints, difficulty,
            courseId: course.id, lessonSlug: lesson.slug,
        }));
        return {id, title};
    });
    const {id, title, slug, revision, status, body} = lesson;
    assets.set('content/lessons/' + course.id + '/' + slug + '.json', JSON.stringify({
        id, title, slug, revision, status, course: summary, exercises,
        markdown: readFileSync(new URL(body, lessonRoot), 'utf8'),
    }));
    assets.set('content/courses/' + course.id + '.json', JSON.stringify({
        ...summary,
        modules: [{id: module.id, title: module.title, lessons: [{id, title, slug, exercises}]}],
    }));
    assets.set('content/courses.json', JSON.stringify({schemaVersion: 1, courses: [summary]}));
    return assets;
}

export function lessonPreviewManifest(): Plugin {
    return {
        name: 'rdlearn-lesson-preview',
        configureServer(server) {
            server.middlewares.use('/content', (request, response, next) => {
                const asset = generateAssets().get('content' + request.url?.split('?')[0]);
                if (asset === undefined) return next();
                response.setHeader('Content-Type', 'application/json; charset=utf-8');
                response.end(asset);
            });
        },
        generateBundle() {
            for (const [fileName, source] of generateAssets()) {
                this.emitFile({type:'asset', fileName, source});
            }
        },
    };
}
