import {useEffect, useState, type ReactNode} from 'react';
import {Button} from './components/ui';
import {messages} from './locales/index.ts';
import Practice from './Practice';
import {PracticeCatalog} from './PracticeCatalog';
import {CourseCatalog} from './CourseCatalog';
import {BookmarksPage} from './learning/BookmarksPage';
import {CoursePage} from './learning/CoursePage';
import {HomePage} from './learning/HomePage';
import {LessonPreviewPage} from './learning/LessonPreviewPage';
import {ProgressPage} from './learning/ProgressPage';
import {SettingsPage} from './learning/SettingsPage';
import {
    lessonPath,
    type CourseManifest,
    type CoursePackage,
    type LessonPreview,
    type PracticeManifest,
    type PreviewExercise,
} from './learning/preview-content';

type LoadState<T> = {status: 'loading' | 'missing' | 'error'} | {status: 'ready'; content: T};

function MissingContent() {
    return (
        <main className="lesson-preview">
            <h1>{messages.app.materialNotFound}</h1>
            <a href="/learn">{messages.app.catalogLink}</a>
        </main>
    );
}

function ContentRoute<T>({
    url,
    render,
    fallbackHref = '/',
    fallbackLabel = messages.app.home,
}: {
    url: string;
    render: (content: T) => ReactNode;
    fallbackHref?: string;
    fallbackLabel?: string;
}) {
    const [state, setState] = useState<LoadState<T>>({status: 'loading'});
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        void fetch(url, {signal: controller.signal})
            .then(async response => {
                if (response.status === 404) {
                    if (!controller.signal.aborted) setState({status: 'missing'});
                    return;
                }
                if (!response.ok) throw new Error('Content request failed.');
                const content = (await response.json()) as T;
                if (!controller.signal.aborted) setState({status: 'ready', content});
            })
            .catch(() => {
                if (!controller.signal.aborted) setState({status: 'error'});
            });
        return () => controller.abort();
    }, [url, retry]);

    if (state.status === 'ready') return render(state.content);
    if (state.status === 'missing') return <MissingContent />;
    if (state.status === 'error')
        return (
            <main className="lesson-preview">
                <p role="alert">{messages.app.loadMaterialError}</p>
                <Button
                    onClick={() => {
                        setState({status: 'loading'});
                        setRetry(value => value + 1);
                    }}
                >
                    {messages.app.retry}
                </Button>
                <p>
                    <a href={fallbackHref}>{fallbackLabel}</a>
                </p>
            </main>
        );
    return (
        <main className="lesson-preview" role="status">
            {messages.app.loadingMaterial}
        </main>
    );
}

const manifestUrl = '/content/courses.json';

export default function resolveRoute(path: string) {
    if (path === '/') {
        return (
            <ContentRoute<CourseManifest>
                url={manifestUrl}
                fallbackHref="/learn"
                fallbackLabel={messages.app.courseCatalog}
                render={({courses}) => <HomePage courses={courses} />}
            />
        );
    }
    if (path === '/playground') return <Practice />;
    if (path === '/progress') return <ProgressPage />;
    if (path === '/bookmarks') return <BookmarksPage />;
    if (path === '/settings') return <SettingsPage />;
    if (path === '/practice') {
        return (
            <ContentRoute<PracticeManifest>
                url="/content/exercises.json"
                render={({exercises}) => <PracticeCatalog exercises={exercises} />}
            />
        );
    }
    if (path === '/learn') {
        return (
            <ContentRoute<CourseManifest>
                url={manifestUrl}
                render={({courses}) => <CourseCatalog courses={courses} />}
            />
        );
    }

    const courseMatch = /^\/learn\/([a-z0-9-]+)$/.exec(path);
    if (courseMatch) {
        return (
            <ContentRoute<CoursePackage>
                url={'/content/courses/' + courseMatch[1] + '.json'}
                render={course => <CoursePage course={course} />}
            />
        );
    }

    const lessonMatch = /^\/learn\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(path);
    if (lessonMatch) {
        const url = '/content/lessons/' + lessonMatch[1] + '/' + lessonMatch[2] + '.json';
        return <ContentRoute<LessonPreview> url={url} render={content => <LessonPreviewPage content={content} />} />;
    }

    const exerciseMatch = /^\/practice\/([a-z0-9-]+)$/.exec(path);
    if (exerciseMatch) {
        const url = '/content/exercises/' + exerciseMatch[1] + '.json';
        return (
            <ContentRoute<PreviewExercise>
                url={url}
                render={exercise => (
                    <Practice exercise={exercise} lessonHref={lessonPath(exercise.courseId, exercise.lessonSlug)} />
                )}
            />
        );
    }

    return null;
}
