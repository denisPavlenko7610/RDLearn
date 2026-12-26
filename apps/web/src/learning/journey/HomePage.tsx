import {useEffect, useState} from 'react';
import {useCloudAccount, useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {ByteDragon} from '../../components/companions/ByteDragon';
import {CharacterArt} from '../../components/companions/CharacterArt';
import {Icon} from '../../components/Icon';
import {Page} from '../../components/Page';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import {resetProgress} from '../../infrastructure/progress/progress-reset';
import {StartRepository} from '../../infrastructure/progress/start-repository';
import {
    findActiveCourse,
    findNextStep,
    findStepModule,
    loadNextStepProgress,
    type NextStep,
    type StepModule,
} from './next-step';
import {findDueQuestions, hasJustArrived} from '../review/review';
import {findReturnVisit, type ReturnVisit} from './return-visit';
import {WelcomeBack} from './WelcomeBack';
import type {CoursePreview} from '../content/preview-content';
import {fetchCourse} from './useNextStep';
import './home-page.css';

type ContinueState =
    | {status: 'loading'}
    | {
          status: 'ready';
          destination: NextStep | null;
          /** Where to go instead of the review. */
          afterReview: NextStep | null;
          module: StepModule | null;
          introduce: boolean;
          visit: ReturnVisit | null;
      }
    | {status: 'error'};

function getActionLabel({reason}: NextStep): string {
    if (reason === 'first-lesson') return messages.home.start;
    return reason === 'course-complete' || reason === 'review'
        ? messages.nextStep.actions[reason]
        : messages.home.continue;
}

export function HomePage({courses}: {courses: CoursePreview[]}) {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
    const cloud = useCloudAccount();
    const [continueState, setContinueState] = useState<ContinueState>({status: 'loading'});
    const [resetState, setResetState] = useState<'idle' | 'resetting' | 'done' | 'error'>('idle');

    useEffect(() => {
        let active = true;
        const publishedCourses = courses.filter(course => course.availability !== 'in-preparation');

        void Promise.all([
            Promise.all(publishedCourses.map(course => fetchCourse(course.id))),
            loadNextStepProgress(database),
            new StartRepository(database).read(),
            database.exerciseAttempts.toArray(),
            database.questionReviews.toArray(),
        ])
            .then(([coursePackages, progress, start, attempts, reviews]) => {
                if (!active) return;
                const course = findActiveCourse(coursePackages, progress);
                const now = Date.now();
                const step = course ? findNextStep(course, progress) : null;
                const reviewReady =
                    course !== undefined &&
                    hasJustArrived(progress, now) &&
                    findDueQuestions(course, progress.lessons, reviews, now).length > 0;
                const destination = course && reviewReady ? findNextStep(course, progress, true) : step;
                const afterReview = destination?.kind === 'review' ? step : null;
                const module = course && step ? findStepModule(course, step, progress) : null;
                const introduce = step?.reason === 'first-lesson' && !start.done;
                const visit = findReturnVisit(coursePackages, progress, attempts, now);
                setContinueState({status: 'ready', destination, afterReview, module, introduce, visit});
            })
            .catch(() => {
                if (active) setContinueState({status: 'error'});
            });

        return () => {
            active = false;
        };
    }, [courses, database, progressRevision]);

    const destination = continueState.status === 'ready' ? continueState.destination : null;
    const afterReview = continueState.status === 'ready' ? continueState.afterReview : null;
    const module = continueState.status === 'ready' ? continueState.module : null;
    const introduce = continueState.status === 'ready' && continueState.introduce;

    const visit = continueState.status === 'ready' ? continueState.visit : null;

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
            setContinueState({
                status: 'ready',
                destination: null,
                afterReview: null,
                module: null,
                introduce: false,
                visit: null,
            });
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
                    <p className="page-eyebrow">{messages.nextStep.title}</p>
                    {destination ? (
                        <>
                            <h1 id="home-title">{destination.title}</h1>
                            <p className="home-intro">{messages.nextStep.reasons[destination.reason]}</p>
                            {destination.minutes !== undefined && (
                                <p className="home-minutes">{messages.nextStep.minutes(destination.minutes)}</p>
                            )}
                            <div className="home-hero-action">
                                <a
                                    className="button-primary button-large"
                                    href={introduce ? '/start' : destination.href}
                                >
                                    {getActionLabel(destination)}
                                    <Icon name="arrow" size={18} />
                                </a>
                                <ByteDragon />
                            </div>
                            {afterReview && <a href={afterReview.href}>{messages.review.skipTo(afterReview.title)}</a>}
                        </>
                    ) : continueState.status === 'loading' ? (
                        <h1 id="home-title" role="status">
                            {messages.nextStep.loading}
                        </h1>
                    ) : (
                        <>
                            <h1 id="home-title">{messages.home.chooseCourse}</h1>
                            <p className="home-intro" role={continueState.status === 'error' ? 'alert' : 'status'}>
                                {continueState.status === 'error'
                                    ? messages.home.restoreLessonError
                                    : messages.home.chooseCoursePrompt}
                            </p>
                            <div className="home-hero-action">
                                <a className="button-primary button-large" href="/learn">
                                    {messages.home.chooseCourse}
                                </a>
                                <ByteDragon />
                            </div>
                        </>
                    )}
                </div>
                <CharacterArt name="mira" mood="happy" />
            </section>

            {visit && <WelcomeBack visit={visit} withQuestion={afterReview === null} />}

            {module && (
                <section aria-labelledby="home-module-title">
                    <h2 id="home-module-title">{module.title}</h2>
                    <ol className="row-list">
                        {module.lessons.map((lesson, index) => (
                            <li key={lesson.id}>
                                <span className={'row-marker' + (lesson.done ? ' done' : '')} aria-hidden="true">
                                    {lesson.done ? <Icon name="check" size={16} /> : index + 1}
                                </span>
                                <a href={lesson.href} aria-current={lesson.current ? 'step' : undefined}>
                                    {lesson.title}
                                </a>
                                {(lesson.current || lesson.done) && (
                                    <span className="row-meta">
                                        {lesson.current ? messages.home.youAreHere : messages.home.lessonDone}
                                    </span>
                                )}
                            </li>
                        ))}
                    </ol>
                </section>
            )}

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
                <h2 id="home-data-title">{messages.home.dataTitle}</h2>
                <p>
                    {messages.home.localNote} {messages.home.cloudNote}
                </p>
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
