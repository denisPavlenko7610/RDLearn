import {useEffect, useState, type ReactNode} from 'react';
import Practice from './Practice';
import {CourseCatalog} from './CourseCatalog';
import {CoursePage} from './learning/CoursePage';
import {LessonPreviewPage} from './learning/LessonPreviewPage';
import {lessonPath, type CourseManifest, type CoursePreview, type LessonPreview, type PreviewExercise} from './learning/preview-content';

type LoadState<T> = {status: 'loading' | 'missing' | 'error'} | {status: 'ready'; content: T};

function ContentRoute<T>({url, render}: {url: string; render: (content: T) => ReactNode}) {
    const [state, setState] = useState<LoadState<T>>({status: 'loading'});
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        void fetch(url, {signal: controller.signal, headers: {Accept: 'application/json'}}).then(async response => {
            const isSpaFallback = response.ok && response.headers.get('Content-Type')?.startsWith('text/html');
            if (response.status === 404 || (isSpaFallback && url !== '/content/courses.json')) {
                if (!controller.signal.aborted) setState({status: 'missing'});
                return;
            }
            if (!response.ok) throw new Error('Content request failed.');
            const content = await response.json() as T;
            if (!controller.signal.aborted) setState({status: 'ready', content});
        }).catch(() => {
            if (!controller.signal.aborted) setState({status: 'error'});
        });
        return () => controller.abort();
    }, [url, retry]);

    if (state.status === 'ready') return render(state.content);
    if (state.status === 'missing') return (
        <main className="lesson-preview"><h1>Материал не найден</h1><a href="/learn">К каталогу</a></main>
    );
    if (state.status === 'error') return (
        <main className="lesson-preview">
            <p role="alert">Не удалось загрузить учебный материал.</p>
            <button className="button-secondary" onClick={() => {
                setState({status: 'loading'});
                setRetry(value => value + 1);
            }}>Повторить</button>
            <p><a href="/">Лаборатория</a></p>
        </main>
    );
    return <main className="lesson-preview" role="status">Загрузка учебного материала…</main>;
}

export default function resolveRoute(path: string) {
    if (path === '/' || path === '/practice') return <Practice />;
    if (path === '/learn') return <ContentRoute<CourseManifest> url="/content/courses.json"
        render={({courses}) => <CourseCatalog courses={courses} />} />;

    const course = /^\/learn\/([a-z0-9-]+)$/.exec(path);
    if (course) return <ContentRoute<CoursePreview> url={'/content/courses/' + course[1] + '.json'}
        render={content => <CoursePage course={content} />} />;

    const lesson = /^\/learn\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(path);
    if (lesson) return <ContentRoute<LessonPreview> url={'/content/lessons/' + lesson[1] + '/' + lesson[2] + '.json'}
        render={content => <LessonPreviewPage content={content} />} />;

    const exercise = /^\/practice\/([a-z0-9-]+)$/.exec(path);
    if (exercise) return <ContentRoute<PreviewExercise> url={'/content/exercises/' + exercise[1] + '.json'}
        render={content => <Practice exercise={content} lessonHref={lessonPath(content.courseId, content.lessonSlug)} />} />;

    return null;
}
