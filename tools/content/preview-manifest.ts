import {applyToExercise, applyToLesson, lessonLanguages, readLessonLanguages} from './lesson-languages.ts';
import {isRunnerLanguage} from '../../packages/runner-protocol/languages.ts';
import {isLivePageKind} from '../../packages/live-page/kinds.ts';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {Plugin} from 'vite';
import {readQuestionIds} from '../../apps/web/src/learning/lessons/activities/question-blocks.ts';
import {courseDirectories} from './courses.ts';
import {estimateLessonMinutes} from './lesson-minutes.ts';
import {readSnippets} from './snippets.ts';

const tracksRoot = new URL('../../content/tracks/', import.meta.url);
const articlesRoot = new URL('../../content/articles/', import.meta.url);

export interface GenerateOptions {
    /** Drafts are visible to authors in dev; production publishes reviewed lessons only. */
    includeDrafts?: boolean;
}

interface CourseModule {
    id: string;
    title: string;
    description: string;
    completion?: {
        story: string;
        skills: string[];
        scene?: ({ speaker: string; mood: string; text: string } | { action: string })[];
    };
    lessonIds: string[];
}

function readLesson(courseRoot: URL, module: CourseModule, lessonId: string, courseId: string) {
    const root = new URL(lessonId + '/', courseRoot);
    const lesson = JSON.parse(readFileSync(new URL('lesson.json', root), 'utf8'));
    if (lesson.id !== lessonId || lesson.courseId !== courseId || lesson.moduleId !== module.id) {
        throw new Error('The lesson must belong to the selected course and module: ' + lessonId);
    }

    const exercises = (lesson.exerciseIds as string[]).map(id => {
        const exercise = JSON.parse(readFileSync(new URL(id + '.json', root), 'utf8'));
        if (
            exercise.id !== id ||
            (!isRunnerLanguage(exercise.language) &&
                !isLivePageKind(exercise.language) &&
                exercise.language !== 'shell') ||
            !['ConsoleOutput', 'VisualSimulation', 'Terminal', 'WebPage'].includes(exercise.kind) ||
            !exercise.tests.length
        ) {
            throw new Error('Unsupported lesson exercise: ' + id);
        }
        return exercise;
    });
    const markdown = readFileSync(new URL(lesson.body, root), 'utf8');
    return {module, lesson, exercises, markdown, languages: readLessonLanguages(root)};
}

/** All languages of the course in the order of the picker; undefined when there is nothing to choose. */
function findCourseLanguages(entries: ReturnType<typeof readLesson>[]): string[] | undefined {
    const languages = new Set(entries.flatMap(({languages}) => [...languages.keys()] as string[]));
    if (languages.size === 0) return undefined;
    const own = entries.find(({exercises}) => exercises.length > 0)!.exercises;
    return [ownLanguage(own), ...lessonLanguages.filter(language => languages.has(language))];
}

/** The language of the code in the lesson as it is written. */
function ownLanguage(exercises: { language: string }[]): string {
    return exercises[0]?.language ?? 'csharp';
}

interface TrackManifest {
    id: string;
    title: string;
    description?: string;
    /** Terms shown before the road map. */
    notice?: string;
    /** Place in the catalog. */
    order?: number;
    /** For a person who has never written code. */
    start?: boolean;
    category?: string;
    choices?: { id: string; title: string; description: string; options: { id: string; title: string }[] }[];
    courseIds?: string[];
    courses?: {
        courseId: string;
        required: boolean;
        branch?: string | string[];
        prerequisiteCourseIds: string[];
        level?: 'junior' | 'middle' | 'senior';
        moduleLevels?: Record<'junior' | 'middle', number[]>;
    }[];
}

const plannedCourses: Record<string, { title: string; description?: string; category?: string }> = JSON.parse(
    readFileSync(new URL('../../content/planned-courses.json', import.meta.url), 'utf8'),
);

/**
 * Levels of one technology, harder each time. A level is a whole course or some modules of it; a level without a course
 * is still planned.
 */
export interface LevelLadder {
    id: string;
    title: string;
    category: string;
    description: string;
    levels: { title: string; description: string; courseId?: string; modules?: string[] }[];
}

const levelLadders: LevelLadder[] = JSON.parse(
    readFileSync(new URL('../../content/levels.json', import.meta.url), 'utf8'),
);

function readTracks(): TrackManifest[] {
    return readdirSync(tracksRoot, {withFileTypes: true})
        .filter(entry => entry.isFile() && entry.name.endsWith('.json'))
        .map(({name}) => name)
        .sort()
        .map(name => JSON.parse(readFileSync(new URL(name, tracksRoot), 'utf8')) as TrackManifest)
        .sort((left, right) => (left.order ?? Infinity) - (right.order ?? Infinity) || left.id.localeCompare(right.id));
}

interface ArticleManifest {
    schemaVersion: 1;
    id: string;
    slug: string;
    locale: string;
    revision: number;
    title: string;
    status: 'draft' | 'review' | 'published' | 'archived';
    body: string;
    tags: string[];
    aliases: string[];
    relatedIds: string[];
    prerequisites?: string[];
    verifiedVersion: string;
    sourceLinks: { label: string; url: string }[];
    folder?: string;
}

function readArticles(): ArticleManifest[] {
    return readdirSync(articlesRoot, {withFileTypes: true})
        .filter(entry => entry.isDirectory())
        .map(({name}) => name)
        .sort()
        .map(name => ({
            ...(JSON.parse(readFileSync(new URL(`${name}/article.json`, articlesRoot), 'utf8')) as ArticleManifest),
            folder: name,
        }));
}

export function hasVisibleArticles(includeDrafts = false): boolean {
    return readArticles().some(
        ({status}) => status === 'published' || (includeDrafts && (status === 'draft' || status === 'review')),
    );
}

export function createArticleAssets(
    manifests: ArticleManifest[],
    readMarkdown: (article: ArticleManifest) => string,
    visibleLessons: ReadonlyMap<
        string,
        { title: string; href: string; exercises?: { id: string; title: string; href: string }[] }
    >,
    includeDrafts = false,
): Map<string, string> {
    const assets = new Map<string, string>();
    const articles = manifests
        .filter(({status}) => status === 'published' || (includeDrafts && (status === 'draft' || status === 'review')))
        .map(article => ({article, markdown: readMarkdown(article)}));
    const articlesById = new Map(
        articles.map(({article, markdown}) => [
            article.id,
            {
                id: article.id,
                slug: article.slug,
                title: article.title,
                description: articleDescription(markdown),
            },
        ]),
    );
    const details = articles.map(article => {
        const {article: manifest, markdown} = article;
        const {body: _bodyFile, relatedIds: _relatedIds, folder: _folder, ...metadata} = manifest;
        const relatedLessons = [];
        const relatedArticles = [];
        const relatedIds: string[] = [];
        for (const id of manifest.relatedIds) {
            const lesson = visibleLessons.get(id);
            if (lesson) {
                relatedLessons.push({id, ...lesson});
                relatedIds.push(id);
                continue;
            }
            const relatedArticle = articlesById.get(id);
            if (relatedArticle && id !== manifest.id) {
                relatedArticles.push({
                    ...relatedArticle,
                    href: `/knowledge/${relatedArticle.slug}`,
                });
                relatedIds.push(id);
            }
        }
        return {
            ...metadata,
            description: articleDescription(markdown),
            relatedIds,
            relatedLessons,
            relatedArticles,
            markdown,
        };
    });
    const summaries = details.map(({id, slug, title, description, tags, aliases}) => ({
        id,
        slug,
        title,
        description,
        tags,
        aliases,
    }));
    assets.set('content/articles.json', JSON.stringify({schemaVersion: 1, articles: summaries}));
    for (const article of details) {
        assets.set(`content/articles/${article.slug}.json`, JSON.stringify(article));
    }
    return assets;
}

function exerciseLink(exercise: Record<string, unknown>) {
    const {id, title, revision, language, difficulty} = exercise;
    const request = exercise.request as { speaker: string; programId: string } | undefined;
    return {
        id,
        title,
        revision,
        language,
        difficulty,
        // A program for a character is extra: it never holds back the lesson or the course.
        optional: request ? true : undefined,
        programId: request?.programId,
        requestedBy: request?.speaker,
    };
}

function requiredExercises<T extends { request?: unknown }>(exercises: T[]): T[] {
    return exercises.filter(({request}) => !request);
}

export function generateAssets({includeDrafts = false}: GenerateOptions = {}): Map<string, string> {
    const visibleStatuses = includeDrafts ? ['draft', 'review', 'published'] : ['review', 'published'];
    const articleManifests = readArticles();
    const articleStatuses = includeDrafts ? visibleStatuses : ['published'];
    const articles = articleManifests.filter(({status}) => articleStatuses.includes(status));
    const assets = new Map<string, string>();
    const courseSummaries: Record<string, unknown>[] = [];
    const visibleLessonsByCourse = new Map<string, string[]>();
    const searchItems: Array<Record<string, unknown> & { type: string; id: string; text: string }> = [];
    const exerciseLinks: ReturnType<typeof exerciseLink>[] = [];

    const packages = courseDirectories.map(directory => {
        const courseRoot = new URL(`../../content/courses/${directory}/`, import.meta.url);
        const course = JSON.parse(readFileSync(new URL('course.json', courseRoot), 'utf8'));
        const courseModules = course.modules as CourseModule[];
        const entries = courseModules
            .flatMap(module => module.lessonIds.map(id => readLesson(courseRoot, module, id, course.id)))
            .filter(({lesson}) => visibleStatuses.includes(lesson.status));

        return {courseRoot, course, courseModules, entries};
    });
    const lessonLinks = new Map<string, { title: string; href: string }>(
        packages.flatMap(({course, entries}) =>
            entries.map(({lesson}) => [lesson.id, {title: lesson.title, href: `/learn/${course.id}/${lesson.slug}`}]),
        ),
    );

    // A lesson may point to a topic that explains why; the topic then offers the way back.
    const allEntries = packages.flatMap(({course, entries}) =>
        entries.map(({lesson}) => ({courseId: course.id as string, lesson})),
    );

    function findDeeper(lesson: { id: string; deeperLessonId?: string }) {
        const topic = allEntries.find(entry => entry.lesson.id === lesson.deeperLessonId);
        return (
            topic && {
                title: topic.lesson.title as string,
                question: topic.lesson.question as string,
                href: `/learn/${topic.courseId}/${topic.lesson.slug}?from=${lesson.id}`,
            }
        );
    }

    function findSources(topicId: string) {
        const sources = allEntries
            .filter(entry => entry.lesson.deeperLessonId === topicId)
            .map(({lesson}) => ({id: lesson.id, ...lessonLinks.get(lesson.id)!}));
        return sources.length ? sources : undefined;
    }

    const visibleCourses = new Map(
        packages
            .filter(({entries}) => entries.length > 0)
            .map(coursePackage => [coursePackage.course.id as string, coursePackage]),
    );
    // Without a visible course a level is shown as planned.
    const ladders = levelLadders.map(ladder => ({
        ...ladder,
        levels: ladder.levels.map(({courseId, modules, ...level}) => {
            const coursePackage = courseId === undefined ? undefined : visibleCourses.get(courseId);
            if (!coursePackage) return {...level, courseId: undefined};
            const entries = coursePackage.entries.filter(({module}) => modules?.includes(module.id) ?? true);
            return {
                ...level,
                courseId,
                modules,
                topics: [...new Set(entries.map(({module}) => module.title))],
                lessonIds: entries.map(({lesson}) => lesson.id),
            };
        }),
    }));

    function findNextLevel(courseId: string) {
        const levels = ladders.find(ladder => ladder.levels.some(level => level.courseId === courseId))?.levels;
        const index = levels?.findLastIndex(level => level.courseId === courseId) ?? 0;
        // A planned level does not stop the way to a ready one after it.
        const next = levels?.slice(index + 1).find(level => level.courseId);
        const first = next?.courseId && visibleCourses.get(next.courseId)?.entries[0];
        return first
            ? {
                title: next.title,
                lessonTitle: first.lesson.title,
                href: `/learn/${next.courseId}/${first.lesson.slug}`,
            }
            : undefined;
    }

    for (const {courseRoot, course, courseModules, entries} of packages) {
        // A course without a visible lesson does not appear at all.
        if (entries.length === 0) continue;
        const lessonLink = (entry: (typeof entries)[number] | undefined) =>
            entry && {
                title: entry.lesson.title,
                href: `/learn/${course.id}/${entry.lesson.slug}`,
            };
        /** Number of the topic as in a reference: section, then lesson. */
        const lessonNumber = (module: CourseModule, lessonId: string) =>
            `${courseModules.indexOf(module) + 1}.${module.lessonIds.indexOf(lessonId) + 1}`;
        const courseSummary = {
            id: course.id,
            title: course.title,
            description: course.description ?? course.outcome,
            availability: 'preview',
        };
        searchItems.push({
            type: 'course',
            id: course.id,
            locale: course.locale,
            title: course.title,
            languages: [...new Set(entries.flatMap(({exercises}) => exercises.map(({language}) => language)))],
            text: `${course.title}\n${courseSummary.description}`,
            tags: [],
            url: `/learn/${course.id}`,
        });

        const courseLanguages = findCourseLanguages(entries);
        entries.forEach(({module, lesson, exercises, markdown, languages}, index) => {
            const nextLesson = lessonLink(entries[index + 1]);
            const lessonAsset = JSON.stringify({
                schemaVersion: 1,
                id: lesson.id,
                slug: lesson.slug,
                revision: lesson.revision,
                title: lesson.title,
                status: lesson.status,
                story: lesson.story,
                course: {id: course.id, title: course.title},
                module: {id: module.id, title: module.title},
                number: lessonNumber(module, lesson.id),
                position: index + 1,
                lessonCount: entries.length,
                previous: lessonLink(entries[index - 1]),
                next: nextLesson,
                markdown,
                language: courseLanguages && ownLanguage(exercises),
                languages:
                    languages.size > 0
                        ? Object.fromEntries(
                            [...languages].map(([language, parts]) => [
                                language,
                                applyToLesson(markdown, ownLanguage(exercises), language, parts),
                            ]),
                        )
                        : undefined,
                minutes: estimateLessonMinutes(markdown, exercises.map(exerciseLink)),
                exercises: exercises.map(exerciseLink),
                relatedLessons: ((lesson.relatedLessonIds ?? []) as string[])
                    .map(id => lessonLinks.get(id))
                    .filter(link => link !== undefined),
                deeper: findDeeper(lesson),
                sources: findSources(lesson.id),
                articles: articles
                    .filter(({relatedIds}) => relatedIds.includes(lesson.id))
                    .map(({slug, title}) => ({title, href: `/knowledge/${slug}`})),
            });
            assets.set(`content/lessons/${course.id}/${lesson.slug}.json`, lessonAsset);
            searchItems.push({
                type: 'lesson',
                id: lesson.id,
                locale: lesson.locale,
                revision: lesson.revision,
                title: lesson.title,
                language: ownLanguage(exercises),
                text: `${course.title}\n${module.title}\n${lesson.title}\n${withoutAnswers(markdown)}`,
                tags: lesson.tags,
                url: `/learn/${course.id}/${lesson.slug}`,
            });

            const moduleExercises = entries
                .filter(entry => entry.module.id === module.id)
                .flatMap(entry =>
                    requiredExercises(entry.exercises).map(({id, revision}) => ({
                        id,
                        revision,
                    })),
                );
            const moduleIndex = courseModules.findIndex(candidate => candidate.id === module.id);
            const nextModuleEntry = courseModules
                .slice(moduleIndex + 1)
                .map(nextModule => entries.find(entry => entry.module.id === nextModule.id))
                .find(entry => entry !== undefined);
            const nextModule = nextModuleEntry
                ? {
                    kind: 'module',
                    title: nextModuleEntry.module.title,
                    href: `/learn/${course.id}/${nextModuleEntry.lesson.slug}`,
                }
                : {
                    kind: 'course',
                    title: course.title,
                    href: `/learn/${course.id}`,
                };
            exercises.forEach((exercise, exerciseIndex) => {
                const {
                    kind,
                    inputMode,
                    grid,
                    terminal,
                    database,
                    purpose,
                    request,
                    statement,
                    starterCode,
                    tests,
                    hints,
                    explanation,
                } = exercise;
                const following = exercises[exerciseIndex + 1];
                const next = following
                    ? {
                        kind: 'exercise',
                        title: following.title,
                        href: '/practice/' + following.id,
                    }
                    : nextLesson
                        ? {kind: 'lesson', ...nextLesson}
                        : {
                            kind: 'course',
                            title: course.title,
                            href: '/learn/' + course.id,
                        };
                assets.set(
                    `content/exercises/${exercise.id}.json`,
                    JSON.stringify({
                        schemaVersion: 1,
                        ...exerciseLink(exercise),
                        kind,
                        inputMode,
                        grid,
                        terminal,
                        database,
                        purpose,
                        request,
                        statement,
                        starterCode,
                        tests,
                        hints,
                        explanation,
                        languages:
                            languages.size > 0
                                ? Object.fromEntries(
                                    [...languages].map(([language, parts]) => {
                                        const {statement, starterCode, tests, hints, explanation} = applyToExercise(
                                            exercise,
                                            language,
                                            parts,
                                        );
                                        return [language, {statement, starterCode, tests, hints, explanation}];
                                    }),
                                )
                                : undefined,
                        courseId: course.id,
                        lessonSlug: lesson.slug,
                        next,
                        module: {
                            id: module.id,
                            title: module.title,
                            completion: module.completion,
                            nextModule,
                            exercises: moduleExercises,
                        },
                        lesson: {
                            id: lesson.id,
                            revision: lesson.revision,
                            exercises: requiredExercises(exercises).map(({id, revision}) => ({id, revision})),
                            requests: exercises
                                .filter(item => item.request)
                                .map(({id, title, request: {speaker}}) => ({
                                    id,
                                    title,
                                    speaker,
                                })),
                            storyLines: lesson.story?.lines,
                            after: lesson.story?.after,
                        },
                    }),
                );
                searchItems.push({
                    type: 'exercise',
                    ...exerciseLink(exercise),
                    id: String(exercise.id),
                    locale: exercise.locale,
                    text: `${course.title}\n${module.title}\n${lesson.title}\n${exercise.title}\n${statement}`,
                    tags: lesson.tags,
                    url: `/practice/${exercise.id}`,
                });
            });
        });

        // Of unfinished lessons only their existence is told: neither titles nor addresses.
        const modules = (course.modules as CourseModule[]).map(module => {
            const ready = entries.filter(entry => entry.module.id === module.id);
            return {
                id: module.id,
                title: module.title,
                description: module.description,
                completion: module.completion,
                comingSoon: ready.length === 0 || undefined,
                moreSoon: (ready.length > 0 && ready.length < module.lessonIds.length) || undefined,
                lessons: ready.map(({lesson, exercises, markdown}) => ({
                    id: lesson.id,
                    slug: lesson.slug,
                    title: lesson.title,
                    number: lessonNumber(module, lesson.id),
                    canDo: lesson.canDo,
                    after: lesson.story?.after,
                    minutes: estimateLessonMinutes(markdown, exercises.map(exerciseLink)),
                    exercises: exercises.map(exerciseLink),
                    questionIds: readQuestionIds(markdown),
                })),
            };
        });
        // Blocks of unpublished lessons stay out; `check` is only for the content tools.
        const publishedLessonIds = entries.map(({lesson}) => lesson.id as string);
        visibleLessonsByCourse.set(course.id, publishedLessonIds);
        const snippets = (existsSync(new URL('snippets.json', courseRoot)) ? readSnippets(courseRoot) : [])
            .filter(({lessonId}) => publishedLessonIds.includes(lessonId))
            .map(({id, title, lessonId, code}) => ({id, title, lessonId, code}));
        courseSummaries.push({...courseSummary, lessonIds: entries.map(({lesson}) => lesson.id)});
        exerciseLinks.push(...entries.flatMap(entry => entry.exercises.map(exerciseLink)));
        assets.set(
            'content/courses/' + course.id + '.json',
            JSON.stringify({
                schemaVersion: 1,
                ...courseSummary,
                outcome: course.outcome,
                prerequisites: course.prerequisites,
                creditRevision: course.creditRevision,
                assessmentRevision: course.assessmentRevision,
                languages: courseLanguages,
                nextLevel: findNextLevel(course.id),
                modules,
                snippets,
            }),
        );
    }

    if (courseSummaries.length === 0) {
        throw new Error('No course has lessons ready for publication.');
    }
    const courseTitles = new Map(packages.map(({course}) => [course.id, course.title as string]));
    const tracks = readTracks().flatMap(
        ({id, title, description, notice, start, category, choices, courseIds, courses}) => {
            const visibleCourseIds = (courseIds ?? courses?.map(node => node.courseId) ?? []).filter(courseId =>
                visibleLessonsByCourse.has(courseId),
            );
            if (!courses && visibleCourseIds.length === 0) return [];
            const lessonIds = [
                ...new Set(visibleCourseIds.flatMap(courseId => visibleLessonsByCourse.get(courseId) ?? [])),
            ];
            return [
                {
                    id,
                    title,
                    description,
                    notice,
                    start,
                    category,
                    choices,
                    courseIds: visibleCourseIds,
                    lessonIds,
                    courses: courses?.map(node => ({
                        ...node,
                        title: courseTitles.get(node.courseId) ?? plannedCourses[node.courseId]?.title,
                        hasPackage: visibleLessonsByCourse.has(node.courseId),
                    })),
                },
            ];
        },
    );
    assets.set(
        'content/courses.json',
        JSON.stringify({
            schemaVersion: 1,
            courses: courseSummaries,
            tracks,
            ladders,
            planned: Object.entries(plannedCourses).flatMap(([id, planned]) =>
                visibleCourses.has(id) ? [] : [{id, ...planned}],
            ),
        }),
    );
    assets.set('content/exercises.json', JSON.stringify({schemaVersion: 1, exercises: exerciseLinks}));
    const articleAssets = createArticleAssets(
        articleManifests,
        article => readFileSync(new URL(`${article.folder ?? article.slug}/${article.body}`, articlesRoot), 'utf8'),
        new Map(
            packages.flatMap(({entries}) =>
                entries.map(({lesson, exercises}) => [
                    lesson.id,
                    {
                        ...lessonLinks.get(lesson.id)!,
                        exercises: exercises.map(({id, title}) => ({
                            id,
                            title,
                            href: `/practice/${id}`,
                        })),
                    },
                ]),
            ),
        ),
        includeDrafts,
    );
    for (const [fileName, source] of articleAssets) {
        assets.set(fileName, source);
    }
    const articleCatalog = JSON.parse(articleAssets.get('content/articles.json')!).articles as {
        id: string;
        slug: string;
        title: string;
        description: string;
        tags: string[];
        aliases: string[];
    }[];
    for (const article of articleCatalog) {
        const detail = JSON.parse(articleAssets.get(`content/articles/${article.slug}.json`)!) as Pick<
            ArticleManifest,
            'locale' | 'revision' | 'verifiedVersion'
        > & { markdown: string };
        searchItems.push({
            type: 'article',
            id: article.id,
            locale: detail.locale,
            revision: detail.revision,
            title: article.title,
            aliases: article.aliases,
            language: article.tags.find(isRunnerLanguage),
            version: detail.verifiedVersion,
            text: `${article.title}\n${article.description}\n${article.aliases.join('\n')}\n${markdownText(detail.markdown)}`,
            tags: article.tags,
            url: `/knowledge/${article.slug}`,
        });
    }
    writeSearchIndex(assets, searchItems);
    return assets;
}

/** Keep catalog order for tie-breaking. Group the larger bodies by type so filters skip unrelated downloads. */
function writeSearchIndex(assets: Map<string, string>, items: Array<{ type: string; id: string; text: string }>) {
    const parts = new Map<string, string>();
    for (const kind of new Set(items.map(item => item.type))) {
        const entries: [string, string][] = [];
        let bytes = 2;

        function flush() {
            if (!entries.length) return;
            const body = JSON.stringify(Object.fromEntries(entries));
            const hash = createHash('sha256').update(body).digest('hex').slice(0, 20);
            assets.set(`content/search/${hash}.json`, body);
            for (const [key] of entries) parts.set(key, hash);
            entries.length = 0;
            bytes = 2;
        }

        for (const {type, id, text} of items) {
            if (type !== kind) continue;
            const key = type + ':' + id;
            const size = Buffer.byteLength(JSON.stringify(key)) + Buffer.byteLength(JSON.stringify(text)) + 2;
            if (bytes + size > 512 * 1024) flush();
            entries.push([key, text]);
            bytes += size;
        }
        flush();
    }
    const headers = items.map(({text: _text, ...item}) => ({
        ...item,
        part: parts.get(item.type + ':' + item.id),
    }));
    assets.set('content/search-index.json', JSON.stringify({schemaVersion: 2, items: headers}));
}

/** Answers of lesson steps must not leak into search results or pre-rendered text; comparisons repeat one code in 12 languages.
 * A note about real projects stays as text. */
function withoutAnswers(markdown: string): string {
    return markdown
        .replace(
            /^```(?:quiz|predict|order|fill|bug|pairs|talk|ask|compare|steps|diagram|\S+ (?:file|change))(?:[ \t][^\n]*)?\r?\n[\s\S]*?^```[ \t]*$/gm,
            '',
        )
        .replace(/^```work[ \t]*\r?\n([\s\S]*?)^```[ \t]*$/gm, (_block, source: string) => source.split(/^--- /m)[0]);
}

function escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, character => {
        switch (character) {
            case '&':
                return '&amp;';
            case '<':
                return '&lt;';
            case '>':
                return '&gt;';
            case '"':
                return '&quot;';
            default:
                return '&#39;';
        }
    });
}

function markdownText(markdown: string): string {
    return withoutAnswers(markdown)
        .replace(/```[^\n]*\n([\s\S]*?)```/g, '$1')
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/^\s{0,3}#{1,6}\s+/gm, '')
        .replace(/^\s{0,3}>\s?/gm, '')
        .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '')
        .replace(/[*_~]{1,3}/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

function paragraphs(text: string): string {
    return text
        .split(/\n\s*\n/)
        .map(paragraph => paragraph.trim())
        .filter(Boolean)
        .map(paragraph => `<p>${escapeHtml(paragraph).replace(/\n/g, ' ')}</p>`)
        .join('');
}

function coursePrerequisites(prerequisites: string[] | undefined): string {
    const content =
        prerequisites === undefined
            ? '<p>Предварительные требования не указаны.</p>'
            : prerequisites.length === 0
                ? '<p>Предварительные знания не требуются.</p>'
                : `<ul>${prerequisites.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
    return `<section aria-labelledby="course-prerequisites-title"><h2 id="course-prerequisites-title">Перед началом курса</h2>${content}</section>`;
}

function staticPage(indexHtml: string, title: string, description: string, content: string): string {
    const rootPlaceholder = /<div\s+id=(?:"root"|'root')\s*><\/div>/i;
    if (!rootPlaceholder.test(indexHtml)) {
        throw new Error('The web index must contain an empty #root element.');
    }

    const titleTag = `<title>${escapeHtml(title)}</title>`;
    const descriptionTag = `<meta name="description" content="${escapeHtml(description)}" />`;
    let html = indexHtml;
    const titlePattern = /<title\b[^>]*>[\s\S]*?<\/title>/i;
    const descriptionPattern = /<meta\b(?=[^>]*\bname=["']description["'])[^>]*>/i;

    html = titlePattern.test(html)
        ? html.replace(titlePattern, titleTag)
        : html.replace(/<\/head>/i, `${titleTag}</head>`);
    html = descriptionPattern.test(html)
        ? html.replace(descriptionPattern, descriptionTag)
        : html.replace(/<\/head>/i, `${descriptionTag}</head>`);

    return html.replace(
        rootPlaceholder,
        `<div id="root"><main class="lesson-preview"><h1>${escapeHtml(title)}</h1>${content}</main></div>`,
    );
}

function descriptionText(value: string): string {
    const text = markdownText(value).replace(/\s+/g, ' ');
    return text.length <= 160 ? text : `${text.slice(0, 157).trimEnd()}…`;
}

function articleDescription(markdown: string): string {
    const firstParagraph = markdown
        .split(/\r?\n\s*\r?\n/)
        .map(paragraph => paragraph.trim())
        .find(paragraph => paragraph && !/^#{1,6}\s/.test(paragraph) && !/^```/.test(paragraph));
    return firstParagraph ? descriptionText(firstParagraph) : '';
}

function readJsonAsset<T>(assets: Map<string, string>, path: string): T {
    const asset = assets.get(path);
    if (asset === undefined) throw new Error(`Missing preview asset: ${path}`);
    return JSON.parse(asset) as T;
}

export function generateStaticPages(
    indexHtml: string,
    assets: Map<string, string> = generateAssets(),
): Map<string, string> {
    const courseIndex = readJsonAsset<{
        courses: { id: string; title: string; description: string }[];
        ladders: LevelLadder[];
        tracks: {
            id: string;
            title: string;
            description?: string;
            notice?: string;
            courses?: { courseId: string; title: string; hasPackage: boolean }[];
        }[];
    }>(assets, 'content/courses.json');
    const articleCatalog = readJsonAsset<{
        articles: { id: string; slug: string; title: string; description: string; tags: string[] }[];
    }>(assets, 'content/articles.json');
    const pages = new Map<string, string>();

    pages.set(
        'knowledge/index.html',
        staticPage(
            indexHtml,
            'Справочник — RDLearn',
            'Короткие разборы понятий и приёмов программирования.',
            articleCatalog.articles.length
                ? articleCatalog.articles
                    .map(
                        ({slug, title, description, tags}) =>
                            `<article><h2><a href="/knowledge/${escapeHtml(slug)}">${escapeHtml(title)}</a></h2>${paragraphs(description)}<p>Категории: ${escapeHtml(tags.join(', '))}</p></article>`,
                    )
                    .join('')
                : '<p>Пока нет опубликованных статей. Статьи появятся здесь после редакторской проверки.</p>',
        ),
    );

    for (const {slug} of articleCatalog.articles) {
        const article = readJsonAsset<{
            title: string;
            description: string;
            verifiedVersion: string;
            markdown: string;
            sourceLinks: { label: string; url: string }[];
            relatedLessons: {
                title: string;
                href: string;
                exercises?: { title: string; href: string }[];
            }[];
            relatedArticles: { title: string; href: string }[];
        }>(assets, `content/articles/${slug}.json`);
        const relatedLessons = article.relatedLessons
            .map(
                ({title, href, exercises = []}) =>
                    `<li><a href="${escapeHtml(href)}">${escapeHtml(title)}</a>${exercises.length ? `<ul>${exercises.map(exercise => `<li><a href="${escapeHtml(exercise.href)}">${escapeHtml(exercise.title)}</a></li>`).join('')}</ul>` : ''}</li>`,
            )
            .join('');
        const relatedArticles = article.relatedArticles
            .map(({title, href}) => `<li><a href="${escapeHtml(href)}">${escapeHtml(title)}</a></li>`)
            .join('');
        const sources = article.sourceLinks
            .map(
                ({label, url}) =>
                    `<li><a href="${escapeHtml(url)}" rel="noopener noreferrer">${escapeHtml(label)}</a></li>`,
            )
            .join('');
        const body = [
            `<article><h1>${escapeHtml(article.title)}</h1>${paragraphs(article.description)}<p>Проверено для ${escapeHtml(article.verifiedVersion)}.</p>${paragraphs(markdownText(article.markdown))}</article>`,
            relatedLessons ? `<section><h2>Связанные уроки и задания</h2><ul>${relatedLessons}</ul></section>` : '',
            relatedArticles ? `<section><h2>Читайте также</h2><ul>${relatedArticles}</ul></section>` : '',
            sources ? `<section><h2>Источники</h2><ul>${sources}</ul></section>` : '',
        ].join('');
        pages.set(
            `knowledge/${slug}/index.html`,
            staticPage(indexHtml, `${article.title} — справочник RDLearn`, descriptionText(article.description), body),
        );
    }

    pages.set(
        'learn/index.html',
        staticPage(
            indexHtml,
            'Карта обучения программированию — RDLearn',
            'Уровни C#, Python и AI: пройди основы, и откроются те же темы глубже.',
            courseIndex.courses
                .map(
                    course =>
                        `<article><h2><a href="/learn/${escapeHtml(course.id)}">${escapeHtml(course.title)}</a></h2>${paragraphs(course.description)}</article>`,
                )
                .join(''),
        ),
    );

    for (const track of courseIndex.tracks) {
        const courses = (track.courses ?? []).map(({courseId, title, hasPackage}) =>
            hasPackage
                ? `<li><a href="/learn/${escapeHtml(courseId)}">${escapeHtml(title)}</a></li>`
                : `<li>${escapeHtml(title)}</li>`,
        );
        pages.set(
            `directions/${track.id}/index.html`,
            staticPage(
                indexHtml,
                `${track.title} — дорожная карта | RDLearn`,
                descriptionText(`Направление «${track.title}». ${track.description ?? ''}`),
                `${paragraphs(track.notice ?? '')}${paragraphs(track.description ?? '')}<ol>${courses.join('')}</ol>`,
            ),
        );
    }

    for (const {id, title, description, levels} of courseIndex.ladders) {
        const list = levels.map((level, index) => {
            const name = `Уровень ${index + 1}. ${level.title}`;
            const link = level.courseId
                ? `<a href="/learn/${escapeHtml(level.courseId)}">${escapeHtml(name)}</a>`
                : escapeHtml(name);
            return `<li>${link}${paragraphs(level.description)}</li>`;
        });
        pages.set(
            `courses/${id}/index.html`,
            staticPage(
                indexHtml,
                `Курсы: ${title} | RDLearn`,
                descriptionText(`${title}: все уровни курса. ${description}`),
                `${paragraphs(description)}<ol>${list.join('')}</ol>`,
            ),
        );
    }

    for (const summary of courseIndex.courses) {
        const course = readJsonAsset<{
            id: string;
            title: string;
            description: string;
            outcome?: string;
            prerequisites?: string[];
            modules: {
                title: string;
                description?: string;
                comingSoon?: boolean;
                lessons: { id: string; slug: string; title: string }[];
            }[];
        }>(assets, `content/courses/${summary.id}.json`);
        const courseContent = [
            paragraphs(course.description),
            paragraphs(course.outcome ?? ''),
            coursePrerequisites(course.prerequisites),
            ...course.modules.map(
                module =>
                    `<section><h2>${escapeHtml(module.title)}</h2>${paragraphs(module.description ?? '')}${module.comingSoon ? '<p>Скоро</p>' : ''}<ul>${module.lessons
                        .map(
                            lesson =>
                                `<li><a href="/learn/${escapeHtml(course.id)}/${escapeHtml(lesson.slug)}">${escapeHtml(lesson.title)}</a></li>`,
                        )
                        .join('')}</ul></section>`,
            ),
        ].join('');
        pages.set(
            `learn/${course.id}/index.html`,
            staticPage(
                indexHtml,
                `${course.title} — курс RDLearn`,
                descriptionText(`${course.title}. ${course.description}`),
                courseContent,
            ),
        );

        for (const module of course.modules) {
            for (const lessonLink of module.lessons) {
                const lesson = readJsonAsset<{
                    id: string;
                    slug: string;
                    title: string;
                    markdown: string;
                    exercises: { id: string; title: string }[];
                    relatedLessons: { title: string; href: string }[];
                    articles: { title: string; href: string }[];
                }>(assets, `content/lessons/${course.id}/${lessonLink.slug}.json`);
                const lessonContent = [
                    paragraphs(markdownText(lesson.markdown)),
                    lesson.exercises.length
                        ? `<h2>Практика</h2><ul>${lesson.exercises
                            .map(
                                exercise =>
                                    `<li><a href="/practice/${escapeHtml(exercise.id)}">${escapeHtml(exercise.title)}</a></li>`,
                            )
                            .join('')}</ul>`
                        : '',
                    lesson.relatedLessons.length
                        ? `<h2>Связанные уроки</h2><ul>${lesson.relatedLessons
                            .map(({href, title}) => `<li><a href="${escapeHtml(href)}">${escapeHtml(title)}</a></li>`)
                            .join('')}</ul>`
                        : '',
                    lesson.articles.length
                        ? `<h2>Статьи по теме</h2><ul>${lesson.articles
                            .map(
                                article =>
                                    `<li><a href="${escapeHtml(article.href)}">${escapeHtml(article.title)}</a></li>`,
                            )
                            .join('')}</ul>`
                        : '',
                ].join('');
                pages.set(
                    `learn/${course.id}/${lesson.slug}/index.html`,
                    staticPage(
                        indexHtml,
                        `${lesson.title} — урок курса ${course.title} | RDLearn`,
                        descriptionText(
                            `Урок «${lesson.title}» курса «${course.title}». ${markdownText(lesson.markdown)}`,
                        ),
                        lessonContent,
                    ),
                );
            }
        }
    }

    return pages;
}

function readSupportUrl(): string {
    const file = new URL('../../apps/web/public/support.json', import.meta.url);
    return JSON.parse(readFileSync(file, 'utf8')).url;
}

export function generateSeoFiles(
    pages: ReadonlyMap<string, string>,
    siteOrigin: string,
    supportUrl: string = readSupportUrl(),
    articleSlugs: readonly string[] = [],
): Map<string, string> {
    const parsedOrigin = new URL(siteOrigin);
    if (parsedOrigin.protocol !== 'https:' || parsedOrigin.origin !== siteOrigin) {
        throw new Error('The site URL must be a canonical HTTPS origin.');
    }

    const pagePaths = new Set([
        '/',
        ...(supportUrl ? ['/support'] : []),
        ...articleSlugs.map(slug => `/knowledge/${slug}`),
        ...[...pages.keys()].map(fileName => `/${fileName.replace(/\/index\.html$/, '')}`),
    ]);
    const sortedPagePaths = [...pagePaths].sort((left, right) => left.localeCompare(right, 'en'));
    const sitemap = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...sortedPagePaths.map(path => `  <url><loc>${escapeXml(new URL(path, siteOrigin).href)}</loc></url>`),
        '</urlset>',
        '',
    ].join('\n');
    const robots = [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        'Disallow: /openapi/',
        'Disallow: /progress',
        'Disallow: /bookmarks',
        'Disallow: /review',
        'Disallow: /settings',
        'Disallow: /playground',
        `Sitemap: ${siteOrigin}/sitemap.xml`,
        '',
    ].join('\n');

    return new Map([
        ['sitemap.xml', sitemap],
        ['robots.txt', robots],
    ]);
}

function escapeXml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

export function lessonPreviewManifest(siteOrigin = 'https://rdlearn.pages.dev'): Plugin {
    return {
        name: 'rdlearn-lesson-preview',
        configureServer(server) {
            // One generation per search, not one full catalog rebuild per part.
            const searchParts = new Map<string, string>();
            server.middlewares.use('/content', (request, response, next) => {
                const path = 'content' + request.url?.split('?')[0];
                let asset = searchParts.get(path);
                if (asset === undefined) {
                    const assets = generateAssets({includeDrafts: true});
                    asset = assets.get(path);
                    if (path === 'content/search-index.json' || path.startsWith('content/search/')) {
                        searchParts.clear();
                        for (const [name, body] of assets) if (name.startsWith('content/search/')) searchParts.set(name, body);
                    }
                }
                if (asset === undefined) return next();
                response.setHeader('Content-Type', 'application/json; charset=utf-8');
                response.end(asset);
            });
        },
        generateBundle: {
            order: 'post',
            handler(_options, bundle) {
                const indexHtml = bundle['index.html'];
                if (!indexHtml || indexHtml.type !== 'asset' || typeof indexHtml.source !== 'string') {
                    throw new Error('The Vite build must emit index.html as a text asset.');
                }

                const assets = generateAssets({
                    includeDrafts: process.env.RDLEARN_INCLUDE_DRAFTS === '1',
                });
                for (const [fileName, source] of assets) {
                    this.emitFile({type: 'asset', fileName, source});
                }
                const pages = generateStaticPages(indexHtml.source, assets);
                for (const [fileName, source] of pages) {
                    this.emitFile({type: 'asset', fileName, source});
                }
                const articleSlugs = JSON.parse(assets.get('content/articles.json')!).articles.map(
                    ({slug}: { slug: string }) => slug,
                );
                for (const [fileName, source] of generateSeoFiles(pages, siteOrigin, undefined, articleSlugs)) {
                    this.emitFile({type: 'asset', fileName, source});
                }
            },
        },
    };
}