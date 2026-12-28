import {useEffect, useState} from 'react';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {ByteDragon} from '../../components/companions/ByteDragon';
import {CharacterArt} from '../../components/companions/CharacterArt';
import {Icon} from '../../components/Icon';
import {Page} from '../../components/Page';
import {messages} from '../../locales/index.ts';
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
import {LevelLadder} from '../courses/LevelLadder';
import {useLadders} from '../courses/useLadders';
import {introductionCourseId, type CoursePreview} from '../content/preview-content';
import {orderCourses, readIntroductionStatus} from './introduction';
import {fetchCourse} from './useNextStep';
import './home-page.css';

type ContinueState =
    | {status: 'loading'}
    | {
          status: 'ready';
          courseId?: string;
          destination: NextStep | null;
          /** Where to go instead of the review. */
          afterReview: NextStep | null;
          module: StepModule | null;
          visit: ReturnVisit | null;
      }
    | {status: 'error'};

function getActionLabel({reason}: NextStep): string {
    if (reason === 'first-lesson') return messages.home.start;
    return reason === 'course-complete' || reason === 'next-level' || reason === 'review'
        ? messages.nextStep.actions[reason]
        : messages.home.continue;
}

export function HomePage({courses}: {courses: CoursePreview[]}) {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
    const [continueState, setContinueState] = useState<ContinueState>({status: 'loading'});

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
            .then(async ([coursePackages, progress, start, attempts, reviews]) => {
                const introduction = coursePackages.find(({id}) => id === introductionCourseId);
                const status = introduction && (await readIntroductionStatus(database, introduction));
                if (!active) return;
                const course = findActiveCourse(orderCourses(coursePackages, status, start.experience), progress);
                const now = Date.now();
                const step = course ? findNextStep(course, progress) : null;
                // A new visitor meets the introduction first; `replace` keeps "Back" out of a loop.
                if (step?.reason === 'first-lesson' && !start.done) {
                    window.history.replaceState(null, '', '/start');
                    window.dispatchEvent(new PopStateEvent('popstate'));
                    return;
                }
                const reviewReady =
                    course !== undefined &&
                    hasJustArrived(progress, now) &&
                    findDueQuestions(course, progress.lessons, reviews, now).length > 0;
                const destination = course && reviewReady ? findNextStep(course, progress, true) : step;
                const afterReview = destination?.kind === 'review' ? step : null;
                const module = course && step ? findStepModule(course, step, progress) : null;
                const visit = findReturnVisit(coursePackages, progress, attempts, now);
                setContinueState({
                    status: 'ready',
                    courseId: course?.id,
                    destination,
                    afterReview,
                    module,
                    visit,
                });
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

    const courseId = continueState.status === 'ready' ? continueState.courseId : undefined;
    const levels = useLadders();
    const ladder =
        courseId !== undefined && levels.status === 'ready'
            ? levels.ladders.find(ladder => ladder.levels.some(level => level.courseId === courseId))
            : undefined;
    const visit = continueState.status === 'ready' ? continueState.visit : null;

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
                                    href={destination.href}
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

            {ladder && <LevelLadder ladder={ladder} currentCourseId={courseId} />}
        </Page>
    );
}
