import {lazy} from 'react';
import '../styles/App.css';
import '../styles/pages.css';
import {ContentRoute, MissingContent} from '../components/ContentRoute';
import {Redirect} from './Redirect';
import {supportUrl} from './site-links.ts';
import {messages} from '../locales/index.ts';
import {
    lessonPath,
    type CourseManifest,
    type CoursePackage,
    type LessonPreview,
    type PreviewExercise,
} from '../learning/content/preview-content';
import type {ArticleCatalog, ArticleDetail} from '../learning/knowledge/knowledge-catalog';

const Practice = lazy(() => import('../practice/pages/Practice'));
const CourseCatalog = lazy(() => import('../learning/catalog/CourseCatalog').then(m => ({default: m.CourseCatalog})));
const HomePage = lazy(() => import('../learning/journey/HomePage').then(m => ({default: m.HomePage})));
const CoursePage = lazy(() => import('../learning/courses/CoursePage').then(m => ({default: m.CoursePage})));
const LessonPreviewPage = lazy(() =>
    import('../learning/lessons/LessonPreviewPage').then(m => ({default: m.LessonPreviewPage})),
);
const StartPage = lazy(() => import('../learning/journey/StartPage').then(m => ({default: m.StartPage})));
const DirectionPage = lazy(() => import('../learning/catalog/DirectionPage').then(m => ({default: m.DirectionPage})));
const TechnologyPage = lazy(() =>
    import('../learning/catalog/TechnologyPage').then(m => ({default: m.TechnologyPage})),
);
const ProgressPage = lazy(() => import('../learning/progress/ProgressPage').then(m => ({default: m.ProgressPage})));
const BookmarksPage = lazy(() => import('../learning/bookmarks/BookmarksPage').then(m => ({default: m.BookmarksPage})));
const ReviewPage = lazy(() => import('../learning/review/ReviewPage').then(m => ({default: m.ReviewPage})));
const ModuleCheckPage = lazy(() =>
    import('../learning/review/ModuleCheckPage').then(m => ({default: m.ModuleCheckPage})),
);
const SettingsPage = lazy(() => import('../learning/settings/SettingsPage').then(m => ({default: m.SettingsPage})));

const ProjectsPage = lazy(() => import('../learning/projects/ProjectsPage').then(m => ({default: m.ProjectsPage})));

const AboutPage = lazy(() => import('../learning/info/InfoPages').then(m => ({default: m.AboutPage})));
const PrivacyPage = lazy(() => import('../learning/info/InfoPages').then(m => ({default: m.PrivacyPage})));
const LicensesPage = lazy(() => import('../learning/info/InfoPages').then(m => ({default: m.LicensesPage})));
const WhatsNewPage = lazy(() => import('../learning/info/InfoPages').then(m => ({default: m.WhatsNewPage})));
const SupportPage = lazy(() => import('../learning/info/InfoPages').then(m => ({default: m.SupportPage})));
const KnowledgeCatalog = lazy(() =>
    import('../learning/knowledge/KnowledgeCatalog').then(m => ({default: m.KnowledgeCatalog})),
);
const KnowledgeArticlePage = lazy(() =>
    import('../learning/knowledge/KnowledgeArticlePage').then(m => ({default: m.KnowledgeArticlePage})),
);
const MissingKnowledgeArticle = lazy(() =>
    import('../learning/knowledge/KnowledgeArticlePage').then(m => ({default: m.MissingKnowledgeArticle})),
);
const SearchPage = lazy(() => import('../learning/search/SearchPage').then(m => ({default: m.SearchPage})));

/** Lessons once had their ids in the address; saved links still open them. */
function OldLessonAddress({courseId, lessonId}: {courseId: string; lessonId: string}) {
    return (
        <ContentRoute<CoursePackage>
            url={'/api/v1/courses/' + courseId}
            render={({modules}) => {
                const lesson = modules.flatMap(({lessons}) => lessons).find(({id}) => id === lessonId);
                return lesson ? <Redirect href={lessonPath(courseId, lesson.slug)} /> : <MissingContent />;
            }}
        />
    );
}

export default function resolveRoute(path: string) {
    if (path === '/') {
        return (
            <ContentRoute<CourseManifest>
                url="/api/v1/courses"
                fallbackHref="/learn"
                fallbackLabel={messages.app.courseCatalog}
                render={({courses}) => <HomePage courses={courses} />}
            />
        );
    }
    if (path === '/start') {
        return (
            <ContentRoute<CoursePackage>
                url="/api/v1/courses/csharp-basic"
                render={course => <StartPage course={course} />}
            />
        );
    }
    if (path === '/playground') return <Practice />;
    if (path === '/progress') return <ProgressPage />;
    if (path === '/bookmarks') return <BookmarksPage />;
    if (path === '/review') {
        return (
            <ContentRoute<CourseManifest>
                url="/api/v1/courses"
                render={({courses}) => <ReviewPage courses={courses} />}
            />
        );
    }
    if (path === '/settings') return <SettingsPage />;
    if (path === '/projects') return <ProjectsPage />;
    if (path === '/search') return <SearchPage />;
    if (path === '/knowledge') {
        return (
            <ContentRoute<ArticleCatalog>
                url="/api/v1/articles"
                render={({articles}) => <KnowledgeCatalog articles={articles} />}
            />
        );
    }
    const knowledgeArticleMatch = /^\/knowledge\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);
    if (knowledgeArticleMatch) {
        return (
            <ContentRoute<ArticleDetail>
                url={'/api/v1/articles/' + knowledgeArticleMatch[1]}
                missing={<MissingKnowledgeArticle />}
                fallbackHref="/knowledge"
                fallbackLabel={messages.knowledge.title}
                render={article => <KnowledgeArticlePage article={article} />}
            />
        );
    }
    if (path === '/about') return <AboutPage />;
    if (path === '/privacy') return <PrivacyPage />;
    if (path === '/licenses') return <LicensesPage />;
    if (path === '/whats-new') return <WhatsNewPage />;
    if (path === '/support' && supportUrl) return <SupportPage />;
    // The former practice catalog lives under the playground now.
    if (path === '/practice') return <Redirect href="/playground" />;
    if (path === '/learn') {
        return (
            <ContentRoute<CourseManifest> url="/api/v1/courses" render={manifest => <CourseCatalog {...manifest} />} />
        );
    }

    const technologyMatch = /^\/courses\/([a-z0-9-]+)$/.exec(path);
    if (technologyMatch) {
        return (
            <ContentRoute<CourseManifest>
                url="/api/v1/courses"
                render={({ladders}) => <TechnologyPage id={technologyMatch[1]} ladders={ladders} />}
            />
        );
    }

    const directionMatch = /^\/directions\/([a-z0-9-]+)$/.exec(path);
    if (directionMatch) {
        return (
            <ContentRoute<CourseManifest>
                url="/api/v1/courses"
                render={manifest => <DirectionPage id={directionMatch[1]} {...manifest} />}
            />
        );
    }

    const courseMatch = /^\/learn\/([a-z0-9-]+)$/.exec(path);
    if (courseMatch) {
        return (
            <ContentRoute<CoursePackage>
                url={'/api/v1/courses/' + courseMatch[1]}
                render={course => <CoursePage course={course} />}
            />
        );
    }

    const checkMatch = /^\/check\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(path);
    if (checkMatch) {
        return (
            <ContentRoute<CoursePackage>
                url={'/api/v1/courses/' + checkMatch[1]}
                render={course => <ModuleCheckPage course={course} moduleId={checkMatch[2]} />}
            />
        );
    }

    const lessonMatch = /^\/learn\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(path);
    if (lessonMatch) {
        const [, courseId, requestedSlug] = lessonMatch;
        return (
            <ContentRoute<LessonPreview>
                url={'/api/v1/lessons/' + courseId + '/' + requestedSlug}
                missing={<OldLessonAddress courseId={courseId} lessonId={requestedSlug} />}
                render={content => <LessonPreviewPage content={content} />}
            />
        );
    }

    const exerciseMatch = /^\/practice\/([a-z0-9-]+)$/.exec(path);
    if (exerciseMatch) {
        return (
            <ContentRoute<PreviewExercise>
                url={'/api/v1/exercises/' + exerciseMatch[1]}
                render={exercise => (
                    <Practice exercise={exercise} lessonHref={lessonPath(exercise.courseId, exercise.lessonSlug)} />
                )}
            />
        );
    }

    return null;
}
