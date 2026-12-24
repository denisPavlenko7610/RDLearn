import {useEffect, useState} from 'react';
import {useCloudAccount, useProgressRevision} from '../cloud-provider';
import {useProgressDatabase} from '../progress-provider';
import {CharacterArt} from '../components/CharacterArt';
import {Icon} from '../components/Icon';
import {Page} from '../components/Page';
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
    const progressRevision = useProgressRevision();
    const cloud = useCloudAccount();
    const [continueState, setContinueState] = useState<ContinueState>({status: 'loading'});
    const [resetState, setResetState] = useState<'idle' | 'resetting' | 'done' | 'error'>('idle');

    useEffect(() => {
        let active = true;
        const publishedCourses = courses.filter(course => course.availability !== 'in-preparation');

        void Promise.all(
            publishedCourses.map(async course => {
                const response = await fetch('/api/v1/courses/' + encodeURIComponent(course.id));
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
    }, [courses, database, progressRevision]);

    const destination = continueState.status === 'ready' ? continueState.destination : null;

    async function resetLocalProgress() {
        setResetState('resetting');
        try {
            // The cloud copy goes first: otherwise the next sync would bring everything back.
            const signedIn = cloud !== null && cloud.state.name !== null;
            const confirmed = window.confirm(
                signedIn ? messages.storage.resetConfirmationWithCloud : messages.storage.resetConfirmation,
            );
            if (!confirmed) {
                setResetState('idle');
                return;
            }
            if (signedIn) await cloud.account.deleteCopy();
            await resetProgress(database, () => true);
            setContinueState({status: 'ready', destination: null});
            setResetState('done');
        } catch {
            setResetState('error');
        }
    }

    return (
        <Page
            className="home-page"
            crumbs={[{label: messages.shell.overview}]}
            documentTitle={messages.app.documentTitle}
        >
            <section className="home-hero" aria-labelledby="home-title">
                <div className="home-hero-copy">
                    <p className="page-eyebrow">{messages.home.eyebrow}</p>
                    <h1 id="home-title">{messages.home.title}</h1>
                    <p className="home-intro">{messages.home.intro}</p>
                    <div className="home-actions">
                        <a className="button-primary button-large" href="/learn">
                            {messages.home.startLearning}
                            <Icon name="arrow" size={18} />
                        </a>
                        <a className="button-secondary button-large" href="/practice">
                            {messages.home.openPractice}
                        </a>
                    </div>
                </div>
                <CharacterArt name="mira" />
                <section className="card home-continue" aria-labelledby="continue-title">
                    <h2 id="continue-title">{messages.home.continueLearning}</h2>
                    {continueState.status === 'loading' ? (
                        <p role="status">{messages.home.checkingLastLesson}</p>
                    ) : destination ? (
                        <>
                            <p>
                                {destination.resumed ? messages.home.lastOpenedLesson : messages.home.startFirstLesson}
                                <strong>{destination.lessonTitle}</strong>
                                {destination.courseTitle}
                            </p>
                            <a className="button-primary" href={destination.href}>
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
                            <a className="button-primary" href="/learn">
                                {messages.home.chooseCourse}
                            </a>
                        </>
                    )}
                </section>
            </section>

            <section aria-labelledby="home-directions-title">
                <h2 id="home-directions-title">{messages.home.chooseDirection}</h2>
                <div className="card-grid">
                    {courses.map(course => (
                        <article className="card card-link" key={course.id}>
                            <div className="card-top">
                                <span className="icon-tile">
                                    <Icon name="book" size={22} />
                                </span>
                                <span className={'badge badge-' + course.availability}>
                                    {messages.home.availability[course.availability]}
                                </span>
                            </div>
                            <h3>{course.title}</h3>
                            <p>{course.description}</p>
                            <a
                                className="card-more"
                                href={course.availability === 'in-preparation' ? '/learn' : '/learn/' + course.id}
                            >
                                {course.availability === 'in-preparation'
                                    ? messages.home.courseCatalog
                                    : messages.home.openCourse}
                                <Icon name="arrow" size={18} />
                            </a>
                        </article>
                    ))}
                    <article className="card card-link">
                        <div className="card-top">
                            <span className="icon-tile">
                                <Icon name="code" size={22} />
                            </span>
                        </div>
                        <h3>{messages.home.practiceTitle}</h3>
                        <p>{messages.home.practiceDescription}</p>
                        <a className="card-more" href="/practice">
                            {messages.home.openPracticeCatalog}
                            <Icon name="arrow" size={18} />
                        </a>
                    </article>
                    <article className="card card-link">
                        <div className="card-top">
                            <span className="icon-tile">
                                <Icon name="terminal" size={22} />
                            </span>
                        </div>
                        <h3>{messages.home.playgroundTitle}</h3>
                        <p>{messages.home.playgroundDescription}</p>
                        <a className="card-more" href="/playground">
                            {messages.home.openPlayground}
                            <Icon name="arrow" size={18} />
                        </a>
                    </article>
                </div>
            </section>

            <section className="card home-data" aria-labelledby="home-data-title">
                <h2 id="home-data-title">{messages.home.backupTitle}</h2>
                <p>
                    {messages.home.localNote} {messages.home.backupDescription}
                </p>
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
        </Page>
    );
}
