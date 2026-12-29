import {lazy, Suspense} from 'react';
import '../styles/App.css';
import '../styles/pages.css';
import {ContentRoute} from '../components/ContentRoute';
import {LoadingState, Page} from '../components/Page';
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

const Practice = lazy(() => import('../practice/pages/Practice'));
const CourseCatalog = lazy(() => import('../learning/catalog/CourseCatalog').then(m => ({default: m.CourseCatalog})));
const HomePage = lazy(() => import('../learning/journey/HomePage').then(m => ({default: m.HomePage})));
const CoursePage = lazy(() => import('../learning/courses/CoursePage').then(m => ({default: m.CoursePage})));
const LessonPreviewPage = lazy(() =>
    import('../learning/lessons/LessonPreviewPage').then(m => ({default: m.LessonPreviewPage})),
);
const StartPage = lazy(() => import('../learning/journey/StartPage').then(m => ({default: m.StartPage})));
const DirectionPage = lazy(() => import('../learning/catalog/DirectionPage').then(m => ({default: m.DirectionPage})));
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
const SupportPage = lazy(() => import('../learning/info/InfoPages').then(m => ({default: m.SupportPage})));

function withSuspense(node: React.ReactNode) {
    const fallback = (
        <Page loading>
            <LoadingState label={messages.app.loadingMaterial} />
        </Page>
    );
    return <Suspense fallback={fallback}>{node}</Suspense>;
}

export default function resolveRoute(path: string) {
    if (path === '/') {
        return (
            <ContentRoute<CourseManifest>
                url="/api/v1/courses"
                fallbackHref="/learn"
                fallbackLabel={messages.app.courseCatalog}
                render={({courses}) => withSuspense(<HomePage courses={courses} />)}
            />
        );
    }
    if (path === '/start') {
        return (
            <ContentRoute<CoursePackage>
                url="/api/v1/courses/csharp-basic"
                render={course => withSuspense(<StartPage course={course} />)}
            />
        );
    }
    if (path === '/playground') return withSuspense(<Practice />);
    if (path === '/progress') return withSuspense(<ProgressPage />);
    if (path === '/bookmarks') return withSuspense(<BookmarksPage />);
    if (path === '/review') {
        return (
            <ContentRoute<CourseManifest>
                url="/api/v1/courses"
                render={({courses}) => withSuspense(<ReviewPage courses={courses} />)}
            />
        );
    }
    if (path === '/settings') return withSuspense(<SettingsPage />);
    if (path === '/projects') return withSuspense(<ProjectsPage />);
    if (path === '/about') return withSuspense(<AboutPage />);
    if (path === '/privacy') return withSuspense(<PrivacyPage />);
    if (path === '/licenses') return withSuspense(<LicensesPage />);
    if (path === '/support' && supportUrl) return withSuspense(<SupportPage />);
    // The former practice catalog lives under the playground now.
    if (path === '/practice') return <Redirect href="/playground" />;
    if (path === '/learn') {
        return (
            <ContentRoute<CourseManifest>
                url="/api/v1/courses"
                render={({courses, tracks}) => withSuspense(<CourseCatalog courses={courses} tracks={tracks} />)}
            />
        );
    }

    const directionMatch = /^\/directions\/([a-z0-9-]+)$/.exec(path);
    if (directionMatch) {
        return (
            <ContentRoute<CourseManifest>
                url="/api/v1/courses"
                render={({courses, tracks}) =>
                    withSuspense(<DirectionPage id={directionMatch[1]} courses={courses} tracks={tracks} />)
                }
            />
        );
    }

    const courseMatch = /^\/learn\/([a-z0-9-]+)$/.exec(path);
    if (courseMatch) {
        return (
            <ContentRoute<CoursePackage>
                url={'/api/v1/courses/' + courseMatch[1]}
                render={course => withSuspense(<CoursePage course={course} />)}
            />
        );
    }

    const checkMatch = /^\/check\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(path);
    if (checkMatch) {
        return (
            <ContentRoute<CoursePackage>
                url={'/api/v1/courses/' + checkMatch[1]}
                render={course => withSuspense(<ModuleCheckPage course={course} moduleId={checkMatch[2]} />)}
            />
        );
    }

    const lessonMatch = /^\/learn\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(path);
    if (lessonMatch) {
        const [, courseId, requestedSlug] = lessonMatch;
        const url = '/api/v1/lessons/' + courseId + '/' + requestedSlug;
        return (
            <ContentRoute<LessonPreview>
                url={url}
                render={content =>
                    content.slug !== requestedSlug ? (
                        <Redirect href={lessonPath(courseId, content.slug)} />
                    ) : (
                        withSuspense(<LessonPreviewPage content={content} />)
                    )
                }
            />
        );
    }

    const exerciseMatch = /^\/practice\/([a-z0-9-]+)$/.exec(path);
    if (exerciseMatch) {
        const url = '/api/v1/exercises/' + exerciseMatch[1];
        return (
            <ContentRoute<PreviewExercise>
                url={url}
                render={exercise =>
                    withSuspense(
                        <Practice
                            exercise={exercise}
                            lessonHref={lessonPath(exercise.courseId, exercise.lessonSlug)}
                        />,
                    )
                }
            />
        );
    }

    return null;
}
