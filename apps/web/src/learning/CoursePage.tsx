import {useEffect, useMemo, useState} from 'react';
import {useProgressDatabase} from '../progress-provider';
import {messages} from '../locales/index.ts';
import {calculateCourseProgress, type CourseProgress} from './course-progress';
import {lessonPath, type CoursePackage} from './preview-content';

type ProgressState =
    {course: CoursePackage; status: 'ready'; progress: CourseProgress} | {course: CoursePackage; status: 'error'};

export function CoursePage({course}: {course: CoursePackage}) {
    const database = useProgressDatabase();
    const exerciseIds = useMemo(
        () => [
            ...new Set(
                course.modules.flatMap(module =>
                    module.lessons.flatMap(lesson => lesson.exercises.map(exercise => exercise.id)),
                ),
            ),
        ],
        [course],
    );
    const [progressState, setProgressState] = useState<ProgressState>();
    const currentProgressState = progressState?.course === course ? progressState : undefined;
    const courseProgress = currentProgressState?.status === 'ready' ? currentProgressState.progress : undefined;
    const progressFailed = currentProgressState?.status === 'error';

    useEffect(() => {
        let active = true;
        void database.exerciseProgress
            .bulkGet(exerciseIds)
            .then(records => {
                if (active)
                    setProgressState({course, status: 'ready', progress: calculateCourseProgress(course, records)});
            })
            .catch(() => {
                if (active) setProgressState({course, status: 'error'});
            });
        return () => {
            active = false;
        };
    }, [course, database, exerciseIds]);

    return (
        <main className="lesson-preview">
            <nav aria-label={messages.course.navigation}>
                <a href="/learn">{messages.course.courseCatalog}</a>
            </nav>
            <h1>{course.title}</h1>
            <p>{messages.course.preview}</p>
            <section aria-labelledby="course-prerequisites-title">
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
            <p role={progressFailed ? 'alert' : 'status'}>
                {progressFailed
                    ? messages.course.progressError
                    : courseProgress
                      ? courseProgress.percentage === null
                          ? messages.course.noRequiredExercises
                          : messages.course.progress(
                                courseProgress.percentage,
                                courseProgress.completedCount,
                                courseProgress.totalCount,
                            )
                      : messages.course.loadingProgress}
            </p>
            {courseProgress?.percentage !== null && courseProgress && (
                <progress aria-label={messages.course.progressLabel} max="100" value={courseProgress.percentage} />
            )}
            {course.modules.map(module => (
                <section key={module.id}>
                    <h2>{module.title}</h2>
                    <ul>
                        {module.lessons.map(lesson => (
                            <li key={lesson.id}>
                                <a href={lessonPath(course.id, lesson.slug)}>{lesson.title}</a>
                                {courseProgress && (
                                    <span>
                                        {' '}
                                        ·{' '}
                                        {messages.course.exerciseCount(
                                            lesson.exercises.filter(exercise =>
                                                courseProgress.completedExerciseIds.has(exercise.id),
                                            ).length,
                                            lesson.exercises.length,
                                        )}
                                    </span>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </main>
    );
}
