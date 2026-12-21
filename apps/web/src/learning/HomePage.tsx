import {useEffect, useState} from 'react';
import {useProgressDatabase} from '../progress-provider';
import {Button} from '../components/ui';
import {messages} from '../locales/index.ts';
import {resetProgress} from '../infrastructure/progress/progress-reset';
import type {CoursePackage, CoursePreview} from './preview-content';
import {findContinueLearningDestination, type ContinueLearningDestination} from './home-page-model';
import {ProgressExportButton} from './ProgressExportButton';
import {ProgressImportControl} from './ProgressImportControl';
import './home-page.css';

type ContinueState =
    {status: 'loading'} | {status: 'ready'; destination: ContinueLearningDestination | null} | {status: 'error'};

export function HomePage({courses}: {courses: CoursePreview[]}) {
    const database = useProgressDatabase();
    const [continueState, setContinueState] = useState<ContinueState>({status: 'loading'});
    const [resetState, setResetState] = useState<'idle' | 'resetting' | 'done' | 'error'>('idle');

    useEffect(() => {
        let active = true;
        const publishedCourses = courses.filter(course => course.availability !== 'in-preparation');

        void Promise.all(
            publishedCourses.map(async course => {
                const response = await fetch('/content/courses/' + encodeURIComponent(course.id) + '.json');
                if (!response.ok) return null;
                return (await response.json()) as CoursePackage;
            }),
        )
            .then(async coursePackages => {
                const openedLessons = await database.lessonProgress.orderBy('lastOpenedAt').toArray();
                if (active) {
                    setContinueState({
                        status: 'ready',
                        destination: findContinueLearningDestination(
                            coursePackages.filter((course): course is CoursePackage => course !== null),
                            openedLessons,
                        ),
                    });
                }
            })
            .catch(() => {
                if (active) setContinueState({status: 'error'});
            });

        return () => {
            active = false;
        };
    }, [courses, database]);

    const destination = continueState.status === 'ready' ? continueState.destination : null;

    async function resetLocalProgress() {
        setResetState('resetting');
        try {
            const reset = await resetProgress(database, message => window.confirm(message));
            if (!reset) {
                setResetState('idle');
                return;
            }
            setContinueState({status: 'ready', destination: null});
            setResetState('done');
        } catch {
            setResetState('error');
        }
    }

    return (
        <main className="home-page">
            <section className="home-hero" aria-labelledby="home-title">
                <div>
                    <p className="home-eyebrow">{messages.home.eyebrow}</p>
                    <h1 id="home-title">{messages.home.title}</h1>
                    <p className="home-intro">{messages.home.intro}</p>
                    <div className="home-actions">
                        <a className="home-primary-link" href="/learn">
                            {messages.home.startLearning}
                        </a>
                        <a href="/practice">{messages.home.openPractice}</a>
                        <a href="/progress">{messages.home.myProgress}</a>
                        <a href="/bookmarks">{messages.home.bookmarks}</a>
                        <a href="/settings">{messages.home.settings}</a>
                    </div>
                </div>
                <section className="home-continue" aria-labelledby="continue-title">
                    <h2 id="continue-title">{messages.home.continueLearning}</h2>
                    {continueState.status === 'loading' ? (
                        <p role="status">{messages.home.checkingLastLesson}</p>
                    ) : destination ? (
                        <>
                            <p>
                                {destination.resumed ? messages.home.lastOpenedLesson : messages.home.startFirstLesson}
                                <br />
                                <strong>{destination.lessonTitle}</strong>
                                <br />
                                {destination.courseTitle}
                            </p>
                            <a className="home-primary-link" href={destination.href}>
                                {destination.resumed ? messages.home.continue : messages.home.startLesson}
                            </a>
                        </>
                    ) : (
                        <>
                            <p role={continueState.status === 'error' ? 'alert' : 'status'}>
                                {continueState.status === 'error'
                                    ? messages.home.restoreLessonError
                                    : messages.home.chooseCoursePrompt}
                            </p>
                            <a className="home-primary-link" href="/learn">
                                {messages.home.chooseCourse}
                            </a>
                        </>
                    )}
                </section>
            </section>

            <section aria-labelledby="home-directions-title">
                <h2 id="home-directions-title">{messages.home.chooseDirection}</h2>
                <div className="home-cards">
                    {courses.map(course => (
                        <article className="home-card" key={course.id}>
                            <p className="home-card-status">{messages.home.availability[course.availability]}</p>
                            <h3>{course.title}</h3>
                            <p>{course.description}</p>
                            {course.availability === 'in-preparation' ? (
                                <a href="/learn">{messages.home.courseCatalog}</a>
                            ) : (
                                <a href={'/learn/' + course.id}>{messages.home.openCourse}</a>
                            )}
                        </article>
                    ))}
                    <article className="home-card">
                        <p className="home-card-status">{messages.home.browserCode}</p>
                        <h3>{messages.home.practiceAndPlayground}</h3>
                        <p>{messages.home.practiceDescription}</p>
                        <a href="/practice">{messages.home.openPracticeCatalog}</a>
                        <a href="/playground">{messages.home.openPlayground}</a>
                    </article>
                </div>
            </section>

            <section className="home-data" aria-labelledby="home-data-title">
                <h2 id="home-data-title">{messages.home.backupTitle}</h2>
                <p>{messages.home.backupDescription}</p>
                <ProgressExportButton />
                <ProgressImportControl />
                <div className="home-progress-reset">
                    <p>{messages.home.resetDescription}</p>
                    <Button
                        variant="stop"
                        disabled={resetState === 'resetting'}
                        onClick={() => void resetLocalProgress()}
                    >
                        {resetState === 'resetting' ? messages.home.resetting : messages.home.reset}
                    </Button>
                    {resetState === 'done' && <p role="status">{messages.home.resetDone}</p>}
                    {resetState === 'error' && <p role="alert">{messages.home.resetError}</p>}
                </div>
            </section>

            <p className="home-local-note">{messages.home.localNote}</p>
        </main>
    );
}
