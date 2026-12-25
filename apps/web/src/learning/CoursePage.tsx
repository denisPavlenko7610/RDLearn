import {useEffect, useState} from 'react';
import {useProgressRevision} from '../cloud-provider';
import {useProgressDatabase} from '../progress-provider';
import {Icon} from '../components/Icon';
import {NextStepCard} from '../components/NextStepCard';
import {Page, PageHeader} from '../components/Page';
import {messages} from '../locales/index.ts';
import {calculateCourseProgress, type CourseProgress} from './course-progress';
import {findNextStep, loadNextStepProgress, type NextStep} from './next-step';
import {lessonPath, type CoursePackage} from './preview-content';
import './course-page.css';

type ProgressState =
    | {course: CoursePackage; status: 'ready'; progress: CourseProgress; nextStep: NextStep | null}
    | {course: CoursePackage; status: 'error'};

export function CoursePage({course}: {course: CoursePackage}) {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
    const [progressState, setProgressState] = useState<ProgressState>();
    const currentProgressState = progressState?.course === course ? progressState : undefined;
    const courseProgress = currentProgressState?.status === 'ready' ? currentProgressState.progress : undefined;
    const nextStep = currentProgressState?.status === 'ready' ? currentProgressState.nextStep : null;
    const progressFailed = currentProgressState?.status === 'error';

    useEffect(() => {
        let active = true;
        void loadNextStepProgress(database)
            .then(progress => {
                if (!active) return;
                setProgressState({
                    course,
                    status: 'ready',
                    progress: calculateCourseProgress(course, progress.exercises),
                    nextStep: findNextStep(course, progress),
                });
            })
            .catch(() => {
                if (active) setProgressState({course, status: 'error'});
            });
        return () => {
            active = false;
        };
    }, [course, database, progressRevision]);

    const completion = courseProgress?.percentage ?? null;

    return (
        <Page
            className="course-page"
            crumbs={[{label: messages.course.courseCatalog, href: '/learn'}, {label: course.title}]}
        >
            <PageHeader
                character="ren"
                eyebrow={course.availability === 'preview' ? messages.course.preview : undefined}
                title={course.title}
                description={course.description}
            />
            <div className="course-layout">
                <div className="course-aside">
                    {nextStep && <NextStepCard step={nextStep} />}
                    <section className="card" aria-labelledby="course-progress-title">
                        <h2 id="course-progress-title">{messages.course.progressLabel}</h2>
                        {completion !== null && (
                            <>
                                <strong className="course-percentage">{completion}%</strong>
                                <progress aria-label={messages.course.progressLabel} max="100" value={completion} />
                            </>
                        )}
                        <p role={progressFailed ? 'alert' : 'status'}>
                            {progressFailed
                                ? messages.course.progressError
                                : courseProgress
                                  ? courseProgress.percentage === null
                                      ? messages.course.noRequiredExercises
                                      : messages.course.progress(
                                            courseProgress.completedCount,
                                            courseProgress.totalCount,
                                        )
                                  : messages.course.loadingProgress}
                        </p>
                    </section>
                    <section className="card" aria-labelledby="course-prerequisites-title">
                        <h2 id="course-prerequisites-title">{messages.course.prerequisitesTitle}</h2>
                        {course.prerequisites === undefined ? (
                            <p>{messages.course.prerequisitesUnspecified}</p>
                        ) : course.prerequisites.length === 0 ? (
                            <p>{messages.course.noPrerequisites}</p>
                        ) : (
                            <ul>
                                {course.prerequisites.map(prerequisite => (
                                    <li key={prerequisite}>{prerequisite}</li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
                <div className="course-modules">
                    {course.modules.map((module, moduleIndex) => (
                        <section className="card course-module" key={module.id}>
                            <p className="page-eyebrow">{messages.course.moduleNumber(moduleIndex + 1)}</p>
                            <h2>{module.title}</h2>
                            <ol className="row-list">
                                {module.lessons.map((lesson, lessonIndex) => {
                                    const completedCount = lesson.exercises.filter(exercise =>
                                        courseProgress?.completedExerciseIds.has(exercise.id),
                                    ).length;
                                    const completed =
                                        lesson.exercises.length > 0 && completedCount === lesson.exercises.length;
                                    const updated = lesson.exercises.some(exercise =>
                                        courseProgress?.updatedExerciseIds.has(exercise.id),
                                    );
                                    return (
                                        <li key={lesson.id}>
                                            <span
                                                className={'row-marker' + (completed ? ' done' : '')}
                                                aria-hidden="true"
                                            >
                                                {completed ? <Icon name="check" size={16} /> : lessonIndex + 1}
                                            </span>
                                            <a href={lessonPath(course.id, lesson.slug)}>{lesson.title}</a>
                                            {courseProgress && (
                                                <span className="row-meta">
                                                    {messages.course.exerciseCount(
                                                        completedCount,
                                                        lesson.exercises.length,
                                                    )}
                                                    {updated && ' · ' + messages.course.exercisesUpdated}
                                                </span>
                                            )}
                                            <Icon name="arrow" size={18} />
                                        </li>
                                    );
                                })}
                            </ol>
                        </section>
                    ))}
                </div>
            </div>
        </Page>
    );
}
