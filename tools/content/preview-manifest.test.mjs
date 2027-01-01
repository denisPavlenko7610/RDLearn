import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {estimateLessonMinutes} from './lesson-minutes.ts';
import {
    generateAssets,
    createArticleAssets,
    generateSeoFiles,
    generateStaticPages,
    hasVisibleArticles,
    lessonPreviewManifest,
} from './preview-manifest.ts';

const courseRoot = new URL('../../content/courses/csharp/basic/', import.meta.url);
const readCourseFile = name => JSON.parse(readFileSync(new URL(name, courseRoot), 'utf8'));
const authoredLessonIds = readCourseFile('course.json').modules.flatMap(module => module.lessonIds);
const authoredExerciseIds = authoredLessonIds.flatMap(id => readCourseFile(`${id}/lesson.json`).exerciseIds);

const pageTemplate =
    '<!doctype html><html><head><title>RDLearn</title><meta name="description" content="Обучение программированию"></head><body><div id="root"></div></body></html>';

function parseAsset(assets, path) {
    const content = assets.get(path);
    assert.ok(content, `Expected generated asset ${path}`);
    return JSON.parse(content);
}

function fullSearchIndex(assets) {
    const catalog = parseAsset(assets, 'content/search-index.json');
    const parts = new Map();
    const items = catalog.items.map(item => {
        assert.equal('text' in item, false);
        const path = `content/search/${item.part}.json`;
        if (!parts.has(path)) {
            assert.ok(Buffer.byteLength(assets.get(path)) <= 512 * 1024);
            parts.set(path, parseAsset(assets, path));
        }
        const text = parts.get(path)[item.type + ':' + item.id];
        assert.equal(typeof text, 'string');
        return {...item, text};
    });
    assert.ok(parts.size > 1);
    assert.equal(parts.size, [...assets.keys()].filter(path => path.startsWith('content/search/')).length);
    return {...catalog, items};
}

function findLesson(assets, courseId, id) {
    const lessons = parseAsset(assets, `content/courses/${courseId}.json`).modules.flatMap(module => module.lessons);
    const slug = lessons.find(lesson => lesson.id === id)?.slug;
    return slug && parseAsset(assets, `content/lessons/${courseId}/${slug}.json`);
}

test('lesson routes use readable slugs while progress keeps stable IDs', () => {
    const assets = generateAssets({includeDrafts: true});
    const course = parseAsset(assets, 'content/courses/csharp-basic.json');
    const firstLesson = course.modules.flatMap(module => module.lessons).find(({id}) => id === 'cs-lesson-001');

    assert.equal(firstLesson.id, 'cs-lesson-001');
    assert.equal(firstLesson.slug, 'first-output');
    const lesson = parseAsset(assets, `content/lessons/csharp-basic/${firstLesson.slug}.json`);
    assert.equal(lesson.id, 'cs-lesson-001');
    assert.equal(lesson.slug, 'first-output');
    // One file per lesson: Cloudflare Pages takes 20 000 files in all.
    assert.equal(assets.has(`content/lessons/csharp-basic/${firstLesson.id}.json`), false);
    assert.equal(parseAsset(assets, 'content/exercises/cs-ex-001.json').lessonSlug, 'first-output');
});

test('publishes authored companion lines to lesson and exercise routes', () => {
    const assets = generateAssets({includeDrafts: true});
    const source = readCourseFile('cs-lesson-002/lesson.json');
    const lesson = findLesson(assets, 'csharp-basic', 'cs-lesson-002');
    const exercise = parseAsset(assets, 'content/exercises/cs-ex-003.json');
    const stories = authoredLessonIds.slice(0, 20).map(id => readCourseFile(`${id}/lesson.json`).story.lines);

    assert.equal(lesson.story.speaker, 'ren');
    assert.equal(lesson.story.lines[0].speaker, 'sam');
    assert.deepEqual(lesson.story.lines, source.story.lines);
    assert.deepEqual(exercise.lesson.storyLines, source.story.lines);
    assert.ok(stories.every(lines => lines?.length === 2));
    assert.equal(stories.flat().length, 40);
});

test('publishes small course and exercise indexes separately from route content', () => {
    const assets = generateAssets();
    const courseIndex = parseAsset(assets, 'content/courses.json');
    const exerciseIndex = parseAsset(assets, 'content/exercises.json');
    const course = parseAsset(assets, 'content/courses/csharp-basic.json');
    const lesson = parseAsset(assets, 'content/lessons/csharp-basic/first-output.json');
    const replayExercise = parseAsset(assets, 'content/exercises/cs-ex-045.json');

    assert.deepEqual(Object.keys(courseIndex.courses[0]).sort(), [
        'availability',
        'description',
        'id',
        'lessonIds',
        'title',
    ]);
    assert.deepEqual(Object.keys(exerciseIndex.exercises[0]).sort(), [
        'difficulty',
        'id',
        'language',
        'revision',
        'title',
    ]);
    assert.equal(course.schemaVersion, 1);
    assert.deepEqual(course.prerequisites, []);
    assert.equal(course.modules[0].lessons[0].slug, 'first-output');
    assert.deepEqual(course.modules[0].lessons[0].after, readCourseFile('cs-lesson-001/lesson.json').story.after);
    assert.equal('markdown' in course, false);
    assert.equal('starterCode' in course, false);
    assert.equal('tests' in course, false);
    assert.match(lesson.markdown, /Console\.WriteLine/);
    assert.equal(replayExercise.inputMode, 'replay');
    assert.equal(
        exerciseIndex.exercises.length,
        courseIndex.courses
            .flatMap(({id}) => parseAsset(assets, `content/courses/${id}.json`).modules)
            .flatMap(module => module.lessons.flatMap(item => item.exercises)).length,
    );

    for (const exercise of exerciseIndex.exercises) {
        const content = parseAsset(assets, `content/exercises/${exercise.id}.json`);
        assert.equal(exercise.revision, content.revision);
        // Requests are listed apart, so they never hold back the lesson.
        assert.equal(
            content.lesson.exercises.some(({id}) => id === exercise.id),
            !exercise.optional,
        );
        assert.equal(
            content.lesson.requests.some(({id}) => id === exercise.id),
            exercise.optional === true,
        );
        assert.equal(content.request?.speaker, exercise.requestedBy);
        assert.equal(content.request?.programId, exercise.programId);
        const module = parseAsset(assets, `content/courses/${content.courseId}.json`).modules.find(
            ({id}) => id === content.module.id,
        );
        assert.ok(module);
        assert.deepEqual(
            content.module.exercises.map(({id, revision}) => ({id, revision})),
            module.lessons
                .flatMap(item => item.exercises)
                .filter(({optional}) => !optional)
                .map(({id, revision}) => ({id, revision})),
        );
        assert.ok(content.statement);
        // A terminal exercise is typed into the simulator and starts from its files, not from code.
        if (content.kind !== 'Terminal') assert.ok(content.starterCode);
        assert.ok(content.tests.length > 0);
    }
});

test('includes module completion details and directs to the next module', () => {
    const assets = generateAssets();
    const firstModuleExercise = parseAsset(assets, 'content/exercises/cs-ex-001.json');
    const lastModuleExercise = parseAsset(assets, 'content/exercises/cs-ex-043.json');

    assert.deepEqual(firstModuleExercise.module.completion, readCourseFile('course.json').modules[0].completion);
    assert.deepEqual(firstModuleExercise.module.nextModule, {
        kind: 'module',
        title: 'Условия, строки и циклы',
        href: '/learn/csharp-basic/comparisons',
    });
    assert.deepEqual(lastModuleExercise.module.nextModule, {
        kind: 'course',
        title: 'C#: основы',
        href: '/learn/csharp-basic',
    });
});

test('publishes a completion scene for every C# Basic module', () => {
    const assets = generateAssets();
    const course = parseAsset(assets, 'content/courses/csharp-basic.json');
    const exercises = course.modules.map(({lessons}) => lessons.flatMap(({exercises: links}) => links)[0].id);

    for (const [index, exerciseId] of exercises.entries()) {
        const scene = parseAsset(assets, `content/exercises/${exerciseId}.json`).module.completion.scene;
        assert.ok(Array.isArray(scene), `module ${index + 1} has no scene`);
        assert.ok(scene.length > 0);
        assert.deepEqual(course.modules[index].completion.scene, scene);
    }
});

test('publishes exercise explanations outside of the searchable index', () => {
    const assets = generateAssets();
    const explanations = ['cs-ex-002', 'cs-ex-004', 'cs-ex-008', 'cs-ex-012', 'cs-ex-016', 'cs-ex-018'].map(
        id => parseAsset(assets, `content/exercises/${id}.json`).explanation,
    );
    const searchIndex = fullSearchIndex(assets);
    const serializedIndex = JSON.stringify(searchIndex);

    assert.ok(explanations.every(explanation => typeof explanation === 'string' && explanation.length > 0));
    assert.ok(searchIndex.items.every(item => !('explanation' in item)));
    for (const explanation of explanations) {
        assert.equal(serializedIndex.includes(explanation), false);
    }
});

test('publishes a searchable text-and-tags index without embedding exercise code', () => {
    const assets = generateAssets();
    const searchIndex = fullSearchIndex(assets);
    const items = new Map(searchIndex.items.map(item => [`${item.type}:${item.id}`, item]));

    assert.equal(searchIndex.schemaVersion, 2);
    assert.equal(items.size, searchIndex.items.length);
    assert.equal(items.get('course:csharp-basic').title, 'C#: основы');
    assert.equal(items.get('course:csharp-basic').url, '/learn/csharp-basic');

    const lesson = items.get('lesson:cs-lesson-001');
    assert.equal(lesson.url, '/learn/csharp-basic/first-output');
    assert.ok(lesson.text.includes('Console.WriteLine'));
    assert.deepEqual(lesson.tags, ['csharp']);

    const exercise = items.get('exercise:cs-ex-001');
    assert.equal(exercise.url, '/practice/cs-ex-001');
    assert.ok(exercise.text.includes('READY'));
    assert.deepEqual(exercise.tags, ['csharp']);
    assert.equal(exercise.language, 'csharp');
    assert.equal(exercise.revision, 2);

    const serializedIndex = JSON.stringify(searchIndex);
    assert.doesNotMatch(serializedIndex, /"(?:starterCode|solution)":|- \[x\]/);
});

test('publishes learned blocks of visible lessons without their check programs', () => {
    const authored = readCourseFile('snippets.json').snippets;
    const snippetsOf = assets => parseAsset(assets, 'content/courses/csharp-basic.json').snippets;

    assert.deepEqual(
        snippetsOf(generateAssets({includeDrafts: true})).map(({id}) => id),
        authored.map(({id}) => id),
    );
    const published = snippetsOf(generateAssets());
    assert.ok(published.length > 0);
    for (const snippet of published) {
        assert.deepEqual(Object.keys(snippet), ['id', 'title', 'lessonId', 'code']);
        assert.notEqual(readCourseFile(`${snippet.lessonId}/lesson.json`).status, 'draft');
    }
});

test('publishes drafts for authors only', () => {
    const lessonIds = assets =>
        parseAsset(assets, 'content/courses/csharp-basic.json').modules.flatMap(module =>
            module.lessons.map(({id}) => id),
        );
    const statusOf = (assets, id) => findLesson(assets, 'csharp-basic', id).status;

    const published = generateAssets();
    for (const id of lessonIds(published)) {
        assert.notEqual(statusOf(published, id), 'draft');
    }
    const preview = generateAssets({includeDrafts: true});
    assert.deepEqual(lessonIds(preview), authoredLessonIds);
    assert.deepEqual(parseAsset(published, 'content/articles.json').articles, []);
    assert.equal(parseAsset(preview, 'content/articles.json').articles.length, 67);
    assert.equal(
        parseAsset(published, 'content/search-index.json').items.filter(({type}) => type === 'article').length,
        0,
    );
    assert.equal(
        parseAsset(preview, 'content/search-index.json').items.filter(({type}) => type === 'article').length,
        67,
    );
    const firstArticle = parseAsset(preview, 'content/articles.json').articles[0];
    const articleSearchItem = fullSearchIndex(preview).items.find(
        ({type, id}) => type === 'article' && id === firstArticle.id,
    );
    assert.equal(articleSearchItem.url, `/knowledge/${firstArticle.slug}`);
    assert.deepEqual(articleSearchItem.tags, firstArticle.tags);
    assert.deepEqual(articleSearchItem.aliases, firstArticle.aliases);
    assert.equal(articleSearchItem.language, 'csharp');
    assert.equal(
        articleSearchItem.version,
        parseAsset(preview, `content/articles/${firstArticle.slug}.json`).verifiedVersion,
    );
    assert.ok(articleSearchItem.text.includes(firstArticle.description));
    assert.ok(articleSearchItem.text.includes(firstArticle.aliases[0]));
    const basicExercises = parseAsset(preview, 'content/exercises.json').exercises.filter(({id}) =>
        id.startsWith('cs-ex-'),
    );
    assert.equal(basicExercises.length, authoredExerciseIds.length);
});

test('exports the knowledge catalog page and lists it in the sitemap', () => {
    const assets = generateAssets();
    const pages = generateStaticPages(pageTemplate, assets);
    const knowledgePage = pages.get('knowledge/index.html');
    assert.ok(knowledgePage);
    assert.match(knowledgePage, /Справочник — RDLearn/);
    assert.match(knowledgePage, /Пока нет опубликованных статей/);
    assert.doesNotMatch(knowledgePage, /csharp-hashset|HashSet/);

    const sitemap = generateSeoFiles(pages, 'https://rdlearn.pages.dev', '', []).get('sitemap.xml');
    assert.match(sitemap, /https:\/\/rdlearn\.pages\.dev\/knowledge/);
});

test('knowledge navigation is visible only when the public article index has entries', () => {
    assert.equal(hasVisibleArticles(), false);
    assert.equal(hasVisibleArticles(true), true);
});

test('links lessons and exercises into one route through the course', () => {
    const assets = generateAssets({includeDrafts: true});
    const visited = [];
    let next = {href: '/practice/cs-ex-001'};
    while (next.href.startsWith('/practice/')) {
        const id = next.href.slice('/practice/'.length);
        visited.push(id);
        next = parseAsset(assets, `content/exercises/${id}.json`).next;
        if (next.kind === 'lesson') {
            const lesson = parseAsset(assets, `content/lessons${next.href.slice('/learn'.length)}.json`);
            assert.equal(lesson.title, next.title);
            next = {href: '/practice/' + lesson.exercises[0].id};
        }
    }
    assert.deepEqual(visited, authoredExerciseIds);
    assert.equal(next.kind, 'course');
});

test('links lessons to visible published articles in all builds', () => {
    const lessonArticles = options => {
        const assets = generateAssets(options);
        return authoredLessonIds.flatMap(id => {
            const lesson = findLesson(assets, 'csharp-basic', id);
            return lesson?.articles.map(({href}) => `${id} ${href}`) ?? [];
        });
    };

    const articlesRoot = new URL('../../content/articles/', import.meta.url);
    const manifests = readdirSync(articlesRoot).map(name =>
        JSON.parse(readFileSync(new URL(`${name}/article.json`, articlesRoot), 'utf8')),
    );
    const expected = (statuses, lessonIds) =>
        manifests
            .filter(({status}) => statuses.includes(status))
            .flatMap(({slug, relatedIds}) =>
                relatedIds.filter(id => lessonIds.includes(id)).map(id => `${id} /knowledge/${slug}`),
            )
            .sort();

    const preview = lessonArticles({includeDrafts: true});
    assert.ok(preview.includes('cs-lesson-008 /knowledge/csharp-for-loop'));
    assert.deepEqual([...preview].sort(), expected(['draft', 'review', 'published'], authoredLessonIds));
    const visibleLessonIds = authoredLessonIds.filter(id => readCourseFile(`${id}/lesson.json`).status !== 'draft');
    assert.deepEqual(lessonArticles().sort(), expected(['published'], visibleLessonIds));
});

test('links the LINQ lesson to its extension article in preview', () => {
    const lesson = findLesson(
        generateAssets({includeDrafts: true}),
        'csharp-intermediate',
        'int-lesson-026',
    );

    assert.ok(lesson.articles.some(({href}) => href === '/knowledge/csharp-extension-methods'));
});

test('links lesson 8 to its related C# article in the author preview', () => {
    const assets = generateAssets({includeDrafts: true});
    const lesson = findLesson(assets, 'csharp-basic', 'cs-lesson-008');
    const pages = generateStaticPages(pageTemplate, assets);
    const lessonPage = pages.get(`learn/csharp-basic/${lesson.slug}/index.html`);

    assert.ok(lessonPage);
    assert.match(lessonPage, /href="\/knowledge\/csharp-for-loop"/);
    assert.ok(pages.has('knowledge/csharp-for-loop/index.html'));
});

test('article API assets omit drafts and links to hidden lessons', () => {
    const markdownReads = [];
    const makeArticle = (id, slug, status, relatedIds = []) => ({
        schemaVersion: 1,
        id,
        slug,
        locale: 'ru',
        revision: 1,
        status,
        title: `Статья ${slug}`,
        body: 'article.md',
        tags: ['csharp'],
        aliases: [`alias ${slug}`],
        relatedIds,
        verifiedVersion: '.NET 11',
        sourceLinks: [{label: 'Docs', url: 'https://example.com'}],
    });
    const manifests = [
        makeArticle('review-id', 'review-article', 'review', ['visible-lesson']),
        makeArticle('published-id', 'published-article', 'published', [
            'visible-lesson',
            'hidden-lesson',
            'review-id',
            'draft-id',
            'published-related-id',
        ]),
        makeArticle('published-related-id', 'published-related', 'published'),
        makeArticle('draft-id', 'draft-article', 'draft', ['visible-lesson']),
        makeArticle('archived-id', 'archived-article', 'archived'),
    ];
    const readMarkdown = article => {
        markdownReads.push(article.slug);
        return `# ${article.title}\n\nПервый абзац ${article.slug}.\n\nВторой абзац.`;
    };
    const visibleLessons = new Map([
        [
            'visible-lesson',
            {
                title: 'Видимый урок',
                href: '/learn/csharp-basic/visible-lesson',
                exercises: [{id: 'visible-exercise', title: 'Практика урока', href: '/practice/visible-exercise'}],
            },
        ],
    ]);
    const assets = createArticleAssets(manifests, readMarkdown, visibleLessons);

    const catalog = JSON.parse(assets.get('content/articles.json'));
    const article = JSON.parse(assets.get('content/articles/published-article.json'));

    assert.deepEqual(
        catalog.articles.map(({slug}) => slug),
        ['published-article', 'published-related'],
    );
    assert.deepEqual(catalog.articles[0], {
        id: 'published-id',
        slug: 'published-article',
        title: 'Статья published-article',
        description: 'Первый абзац published-article.',
        tags: ['csharp'],
        aliases: ['alias published-article'],
    });
    assert.deepEqual(article.relatedIds, ['visible-lesson', 'published-related-id']);
    assert.deepEqual(article.relatedLessons, [
        {
            id: 'visible-lesson',
            title: 'Видимый урок',
            href: '/learn/csharp-basic/visible-lesson',
            exercises: [{id: 'visible-exercise', title: 'Практика урока', href: '/practice/visible-exercise'}],
        },
    ]);
    assert.deepEqual(article.relatedArticles, [
        {
            id: 'published-related-id',
            slug: 'published-related',
            title: 'Статья published-related',
            description: 'Первый абзац published-related.',
            href: '/knowledge/published-related',
        },
    ]);
    assert.equal(article.markdown, '# Статья published-article\n\nПервый абзац published-article.\n\nВторой абзац.');
    assert.equal(article.verifiedVersion, '.NET 11');
    assert.deepEqual(article.sourceLinks, [{label: 'Docs', url: 'https://example.com'}]);
    assert.equal('body' in article, false);
    assert.deepEqual(markdownReads, ['published-article', 'published-related']);

    const authorAssets = createArticleAssets(manifests, readMarkdown, visibleLessons, true);
    const authorCatalog = JSON.parse(authorAssets.get('content/articles.json'));
    assert.deepEqual(
        authorCatalog.articles.map(({slug}) => slug),
        ['review-article', 'published-article', 'published-related', 'draft-article'],
    );
    assert.deepEqual(JSON.parse(authorAssets.get('content/articles/draft-article.json')).relatedLessons, [
        {
            id: 'visible-lesson',
            title: 'Видимый урок',
            href: '/learn/csharp-basic/visible-lesson',
            exercises: [{id: 'visible-exercise', title: 'Практика урока', href: '/practice/visible-exercise'}],
        },
    ]);
});

test('pre-renders a published article route with safe text and related learning links', () => {
    const assets = generateAssets();
    assets.set(
        'content/articles.json',
        JSON.stringify({
            schemaVersion: 1,
            articles: [
                {
                    id: 'kb-sample',
                    slug: 'sample-article',
                    title: 'Статья <пример>',
                    description: 'Описание статьи.',
                    tags: ['csharp'],
                },
            ],
        }),
    );
    assets.set(
        'content/articles/sample-article.json',
        JSON.stringify({
            title: 'Статья <пример>',
            description: 'Описание статьи.',
            verifiedVersion: '.NET 11',
            markdown: '# Статья\n\nТекст примера.',
            sourceLinks: [{label: 'Документация', url: 'https://example.com/docs'}],
            relatedLessons: [
                {
                    title: 'Урок',
                    href: '/learn/csharp-basic/lesson',
                    exercises: [{title: 'Задание', href: '/practice/exercise-1'}],
                },
            ],
            relatedArticles: [{title: 'Другой материал', href: '/knowledge/another-article'}],
        }),
    );

    const pages = generateStaticPages(pageTemplate, assets);
    const page = pages.get('knowledge/sample-article/index.html');
    assert.ok(page);
    assert.match(page, /Статья &lt;пример&gt;/);
    assert.match(page, /Проверено для \.NET 11/);
    assert.match(page, /href="\/learn\/csharp-basic\/lesson"/);
    assert.match(page, /href="\/practice\/exercise-1"/);
    assert.match(page, /href="https:\/\/example\.com\/docs"/);
    assert.match(page, /href="\/knowledge\/another-article"/);
    assert.doesNotMatch(page, /<h1>Статья <пример><\/h1>/);

    const sitemap = generateSeoFiles(pages, 'https://rdlearn.example', '', ['sample-article']).get('sitemap.xml');
    const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
    assert.equal(urls.filter(url => url === 'https://rdlearn.example/knowledge/sample-article').length, 1);
});

test('pre-renders escaped article links in the lesson page', () => {
    const assets = generateAssets();
    const lessonPath = 'content/lessons/csharp-basic/first-output.json';
    const lesson = parseAsset(assets, lessonPath);
    const render = articles => {
        assets.set(lessonPath, JSON.stringify({...lesson, articles}));
        return generateStaticPages(pageTemplate, assets).get('learn/csharp-basic/first-output/index.html');
    };

    assert.match(
        render([{title: 'List<T>', href: '/knowledge/csharp-list'}]),
        /<h2>Статьи по теме<\/h2><ul><li><a href="\/knowledge\/csharp-list">List&lt;T&gt;<\/a>/,
    );
    assert.doesNotMatch(render([]), /Статьи по теме/);
});

test('pre-renders educational text for published course, lesson, and exercise routes', () => {
    const pages = generateStaticPages(pageTemplate);

    const coursePage = pages.get('learn/csharp-basic/index.html');
    assert.ok(coursePage);
    assert.match(coursePage, /C#: основы/);
    assert.match(coursePage, /Предварительные знания не требуются\./);
    assert.match(coursePage, /Вывод в консоль/);

    const lessonPage = pages.get('learn/csharp-basic/first-output/index.html');
    assert.ok(lessonPage);
    assert.match(lessonPage, /Console\.WriteLine/);

    // Exercises open from the shell: a page for each would use up the files of the free hosting.
    assert.equal(
        [...pages.keys()].some(name => name.startsWith('practice/')),
        false,
    );
});

test('pre-renders an explicit message when a legacy course omits prerequisites', () => {
    const assets = generateAssets();
    const coursePath = 'content/courses/csharp-basic.json';
    const {prerequisites, ...legacyCourse} = parseAsset(assets, coursePath);
    assert.deepEqual(prerequisites, []);
    assets.set(coursePath, JSON.stringify(legacyCourse));

    const pages = generateStaticPages(pageTemplate, assets);
    const coursePage = pages.get('learn/csharp-basic/index.html');

    assert.ok(coursePage);
    assert.match(coursePage, /Предварительные требования не указаны\./);
});

test('adds unique page titles and descriptions to every published route', () => {
    const pages = generateStaticPages(
        '<html><head><title>web</title><meta name="description" content="Default description"></head><body><div id="root"></div></body></html>',
    );
    const metadata = [...pages.values()].map(page => {
        const title = page.match(/<title>(.*?)<\/title>/)?.[1];
        const description = page.match(/<meta name="description" content="(.*?)"\s*\/?\s*>/)?.[1];

        assert.ok(title);
        assert.ok(description);
        // An escaped character such as &lt; is one character for the reader.
        assert.ok(description.replace(/&(?:amp|lt|gt|quot|#39);/g, ' ').length <= 160);
        return {title, description};
    });

    assert.equal(new Set(metadata.map(({title}) => title)).size, pages.size);
    assert.equal(new Set(metadata.map(({description}) => description)).size, pages.size);
});

test('generates a sitemap and robots.txt for the public site origin', () => {
    const pages = generateStaticPages(pageTemplate);
    const seoFiles = generateSeoFiles(pages, 'https://rdlearn.example', '');
    const sitemap = seoFiles.get('sitemap.xml');
    const robots = seoFiles.get('robots.txt');

    assert.ok(sitemap);
    assert.ok(robots);
    const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
    assert.equal(urls.length, pages.size + 1);
    assert.equal(new Set(urls).size, urls.length);
    assert.ok(urls.includes('https://rdlearn.example/'));
    assert.ok(urls.includes('https://rdlearn.example/learn'));
    assert.ok(urls.includes('https://rdlearn.example/learn/csharp-basic'));
    assert.ok(urls.includes('https://rdlearn.example/learn/csharp-basic/first-output'));
    assert.doesNotMatch(sitemap, /index\.html/);
    assert.match(robots, /^User-agent: \*\nAllow: \/$/m);
    assert.match(robots, /Disallow: \/api\//);
    assert.match(robots, /Disallow: \/progress/);
    assert.match(robots, /Sitemap: https:\/\/rdlearn\.example\/sitemap\.xml/);
});

test('adds published article routes to the sitemap', () => {
    const pages = generateStaticPages(pageTemplate);
    const sitemap = generateSeoFiles(pages, 'https://rdlearn.example', '', ['published-article']).get('sitemap.xml');

    assert.match(sitemap, /https:\/\/rdlearn\.example\/knowledge\/published-article</);
    assert.doesNotMatch(sitemap, /draft-article/);
});

test('lists /support in the sitemap only with a Donatello address', () => {
    const pages = generateStaticPages(pageTemplate);
    const sitemap = supportUrl => generateSeoFiles(pages, 'https://rdlearn.example', supportUrl).get('sitemap.xml');

    assert.match(sitemap('https://donatello.to/example'), /rdlearn\.example\/support</);
    assert.doesNotMatch(sitemap(''), /\/support</);
});

test('rejects a site URL that is not an HTTPS origin', () => {
    const pages = generateStaticPages(pageTemplate);

    assert.throws(() => generateSeoFiles(pages, 'http://rdlearn.example'));
    assert.throws(() => generateSeoFiles(pages, 'https://rdlearn.example/path'));
});

test('escapes authored markup in pre-rendered educational text', () => {
    const assets = generateAssets();
    const lessonPath = 'content/lessons/csharp-basic/first-output.json';
    const lesson = parseAsset(assets, lessonPath);
    assets.set(lessonPath, JSON.stringify({...lesson, markdown: '<script>alert(1)</script>'}));
    const pages = generateStaticPages(pageTemplate, assets);
    const lessonPage = pages.get('learn/csharp-basic/first-output/index.html');

    assert.ok(lessonPage);
    assert.match(lessonPage, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.doesNotMatch(lessonPage, /<script>alert\(1\)<\/script>/);
    assert.match(lessonPage, /<meta name="description" content="[^\"]*&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test('escapes course prerequisite labels in the pre-rendered course page', () => {
    const assets = generateAssets();
    const coursePath = 'content/courses/csharp-basic.json';
    const course = parseAsset(assets, coursePath);
    assets.set(coursePath, JSON.stringify({...course, prerequisites: ['<script>alert(1)</script>']}));
    const pages = generateStaticPages(pageTemplate, assets);
    const coursePage = pages.get('learn/csharp-basic/index.html');

    assert.ok(coursePage);
    assert.match(coursePage, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.doesNotMatch(coursePage, /<script>alert\(1\)<\/script>/);
});

test('emits pre-rendered routes as Vite build assets', () => {
    const emitted = [];
    const plugin = lessonPreviewManifest('https://rdlearn.example');
    const template =
        '<html><head><title>RDLearn</title><meta name="description" content="Обучение программированию"></head><body><div id="root"></div><script src="/assets/app.js"></script></body></html>';

    assert.equal(plugin.generateBundle.order, 'post');
    plugin.generateBundle.handler.call(
        {emitFile: asset => emitted.push(asset)},
        {},
        {
            'index.html': {
                type: 'asset',
                fileName: 'index.html',
                source: template,
            },
        },
    );

    const pages = new Map(emitted.map(asset => [asset.fileName, asset.source.toString()]));
    assert.match(pages.get('learn/csharp-basic/first-output/index.html'), /Console\.WriteLine/);
    assert.match(pages.get('learn/csharp-basic/first-output/index.html'), /src="\/assets\/app\.js"/);
    assert.match(
        pages.get('learn/csharp-basic/first-output/index.html'),
        /<title>Вывод в консоль: Console\.WriteLine — урок курса C#: основы \| RDLearn<\/title>/,
    );
    assert.match(
        pages.get('learn/csharp-basic/first-output/index.html'),
        /<meta name="description" content="Урок «Вывод в консоль: Console\.WriteLine»/,
    );
    assert.match(pages.get('sitemap.xml'), /https:\/\/rdlearn\.example\/learn/);
    assert.match(pages.get('robots.txt'), /Sitemap: https:\/\/rdlearn\.example\/sitemap\.xml/);
});

test('lists the fully reviewed basic course without unfinished modules', () => {
    const assets = generateAssets();
    const source = readCourseFile('course.json');
    const course = parseAsset(assets, 'content/courses/csharp-basic.json');
    assert.equal(course.outcome, source.outcome);
    assert.equal(course.modules.length, source.modules.length);

    const drafts = authoredLessonIds
        .map(id => readCourseFile(`${id}/lesson.json`))
        .filter(({status}) => status === 'draft');
    assert.equal(drafts.length, 0);
    const page = generateStaticPages(pageTemplate, assets).get('learn/csharp-basic/index.html');
    const visible = new Set(course.modules.flatMap(({lessons}) => lessons.map(({id}) => id)));
    for (const id of authoredLessonIds) {
        assert.equal(visible.has(id), true);
        assert.ok(page.includes(readCourseFile(`${id}/lesson.json`).slug));
    }
    for (const [index, module] of course.modules.entries()) {
        const {description, lessonIds} = source.modules[index];
        const ready = module.lessons.length;
        assert.equal(module.description, description);
        assert.equal(ready, lessonIds.length);
        assert.notEqual(module.comingSoon, true);
        assert.notEqual(module.moreSoon, true);
    }
    assert.doesNotMatch(page, /Скоро/);
});

test('estimates lesson time from text, examples, steps and required exercises', () => {
    const words = count => 'слово '.repeat(count);
    const example = '\n```csharp run\nConsole.WriteLine(1);\n```\n';
    const quiz = '\n```quiz cs-q-001\nОдин два три?\n```\n';
    const easy = {difficulty: 'easy'};
    const estimate = estimateLessonMinutes;
    assert.equal(estimate(words(150), [easy]), 5);
    assert.equal(estimate(words(151), [easy]), 10);
    assert.equal(estimate(words(150) + example, [easy]), 10);
    assert.equal(estimate(words(75) + quiz, [easy]), 5);
    assert.equal(estimate(words(75) + quiz + quiz, [easy]), 10);
    assert.equal(estimate('', [easy, {...easy, optional: true}]), 5);
    assert.equal(estimate('\n```csharp\n' + words(900) + '\n```\n', [easy]), 5);
});

test('publishes every course of the author preview', () => {
    const ids = assets => parseAsset(assets, 'content/courses.json').courses.map(({id}) => id);
    // A folder that is missing from courses.ts would stay invisible on the site.
    const courses = new URL('../../content/courses/', import.meta.url);
    const written = readdirSync(courses, {recursive: true})
        .filter(path => path.endsWith('course.json'))
        .map(path => JSON.parse(readFileSync(new URL(path.replaceAll('\\', '/'), courses), 'utf8')).id);

    const authorPreviewIds = ids(generateAssets({includeDrafts: true}));
    const productionIds = ids(generateAssets());

    assert.deepEqual(authorPreviewIds.toSorted(), written.toSorted());
    assert.ok(authorPreviewIds.includes('unity-reflex'));
    assert.ok(!productionIds.includes('unity-reflex'));
    assert.deepEqual(productionIds.toSorted(), authorPreviewIds.filter(id => id !== 'unity-reflex').toSorted());
});

test('leads from a lesson to a published topic and back', () => {
    const assets = generateAssets();
    const lesson = path => parseAsset(assets, `content/lessons/${path}.json`);
    const source = findLesson(assets, 'csharp-basic', 'cs-lesson-013');
    const topic = lesson('computer-science-basic/hash-tables');

    assert.equal(source.deeper.href, '/learn/computer-science-basic/hash-tables?from=cs-lesson-013');
    assert.ok(source.deeper.question);
    assert.deepEqual(
        topic.sources.map(({id}) => id),
        ['cs-lesson-013', 'int-lesson-019'],
    );
    assert.equal(lesson('csharp-basic/first-output').deeper, undefined);
});

test('shares existing course and lesson IDs in both pilot tracks', () => {
    const assets = generateAssets();
    const {tracks} = parseAsset(assets, 'content/courses.json');
    const published = new Set(parseAsset(assets, 'content/courses.json').courses.map(course => course.id));
    for (const id of ['backend-dotnet', 'unity-developer']) {
        const definition = JSON.parse(
            readFileSync(new URL(`../../content/tracks/${id}.json`, import.meta.url), 'utf8'),
        );
        const courseIds = definition.courses.map(({courseId}) => courseId).filter(courseId => published.has(courseId));
        assert.ok(courseIds.includes('csharp-basic'));
        const expected = courseIds.flatMap(courseId =>
            parseAsset(assets, `content/courses/${courseId}.json`).modules.flatMap(module =>
                module.lessons.map(lesson => lesson.id),
            ),
        );
        const track = tracks.find(entry => entry.id === id);
        assert.deepEqual(track?.courseIds, courseIds);
        assert.deepEqual(track?.lessonIds, [...new Set(expected)]);
        assert.equal(track.lessonIds.filter(id => id === 'cs-lesson-001').length, 1);
    }
});

test('resolves recommended lessons to their source routes and keeps them in static HTML', () => {
    const assets = generateAssets();
    const pages = generateStaticPages(pageTemplate, assets);
    const lessons = new Map(
        [...assets]
            .filter(([key]) => key.startsWith('content/lessons/'))
            .map(([, value]) => {
                const lesson = JSON.parse(value);
                return [lesson.id, lesson];
            }),
    );
    const recommendations = {
        'int-lesson-001': ['cs-lesson-003', 'cs-lesson-010'],
        'py-lesson-004': ['py-lesson-002'],
        'ai-lesson-001': ['py-lesson-005', 'py-lesson-002'],
        'ai-lesson-002': ['py-lesson-002'],
    };
    for (const [id, sourceIds] of Object.entries(recommendations)) {
        const consumer = lessons.get(id);
        const path = `learn/${consumer.course.id}/${consumer.slug}/index.html`;
        assert.deepEqual(
            consumer.relatedLessons,
            sourceIds.map(sourceId => {
                const source = lessons.get(sourceId);
                const href = `/learn/${source.course.id}/${source.slug}`;
                assert.ok(pages.has(href.slice(1) + '/index.html'));
                assert.ok(pages.get(path).includes(`href="${href}"`));
                return {title: source.title, href};
            }),
        );
    }
});

test('numbers the topics and links each level to the next one', () => {
    const assets = generateAssets();
    const {ladders} = parseAsset(assets, 'content/courses.json');
    const csharp = ladders.find(({id}) => id === 'csharp');
    assert.deepEqual(
        csharp.levels.map(({courseId}) => courseId),
        ['csharp-basic', 'csharp-junior', 'csharp-intermediate', 'csharp-advanced'],
    );

    const python = ladders.find(({id}) => id === 'python');
    const course = parseAsset(assets, 'content/courses/python-basics.json');
    const ready = python.levels.filter(({courseId}) => courseId);
    assert.deepEqual(
        ready.flatMap(({lessonIds}) => lessonIds).sort(),
        course.modules.flatMap(({lessons}) => lessons.map(({id}) => id)).sort(),
    );
    assert.ok(ready.every(({topics}) => topics.length > 0));
    assert.equal(python.levels.at(-1).courseId, undefined);

    const basic = parseAsset(assets, 'content/courses/csharp-basic.json');
    const junior = parseAsset(assets, 'content/courses/csharp-junior.json');
    assert.equal(basic.modules[1].lessons[2].number, '2.3');
    assert.deepEqual(basic.nextLevel, {
        title: 'Уверенный код',
        lessonTitle: junior.modules[0].lessons[0].title,
        href: '/learn/csharp-junior/' + junior.modules[0].lessons[0].slug,
    });
    const advanced = parseAsset(assets, 'content/courses/csharp-advanced.json');
    assert.equal(
        parseAsset(assets, 'content/courses/csharp-intermediate.json').nextLevel.href,
        '/learn/csharp-advanced/' + advanced.modules[0].lessons[0].slug,
    );
    assert.equal(advanced.nextLevel, undefined);
});

test("never publishes the author's solution", () => {
    for (const [name, source] of generateAssets()) {
        if (name.startsWith('content/exercises/')) assert.equal('solution' in JSON.parse(source), false, name);
    }
});
