import {useEffect, useRef, useState} from 'react';
import {useProgressRevision} from '../../infrastructure/cloud/cloud-provider';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {messages} from '../../locales/index.ts';
import {lessonPath, type CoursePackage} from '../content/preview-content';
import {calculateCourseProgress} from '../courses/course-progress';
import {indexProgress, isLessonDone, loadNextStepProgress} from '../journey/next-step';
import {fetchCourse} from '../journey/useNextStep';

interface Outline {
    course: CoursePackage;
    done: ReadonlySet<string>;
    completedCount: number;
    totalCount: number;
}

/** Numbered topics of the course beside the lesson, as in a reference book. */
export function CourseOutline({courseId, lessonId}: { courseId: string; lessonId: string }) {
    const database = useProgressDatabase();
    const progressRevision = useProgressRevision();
    const [outline, setOutline] = useState<Outline>();
    const list = useRef<HTMLElement>(null);

    useEffect(() => {
        let active = true;
        void Promise.all([fetchCourse(courseId), loadNextStepProgress(database)])
            .then(([course, progress]) => {
                if (!active) return;
                const index = indexProgress(progress);
                const lessons = course.modules.flatMap(module => module.lessons);
                setOutline({
                    course,
                    done: new Set(lessons.filter(lesson => isLessonDone(lesson, index)).map(({id}) => id)),
                    ...calculateCourseProgress(course, progress.exercises),
                });
            })
            // The lesson itself works without the outline.
            .catch(() => undefined);
        return () => {
            active = false;
        };
    }, [courseId, database, progressRevision]);

    const loadedCourse = outline?.course.id;
    useEffect(() => {
        const nav = list.current;
        const current = nav?.querySelector<HTMLElement>('[aria-current]');
        if (nav && current) nav.scrollTop = current.offsetTop - nav.clientHeight / 2;
    }, [loadedCourse, lessonId]);

    if (!outline || outline.course.id !== courseId) return null;
    const {course, done, completedCount, totalCount} = outline;
    return (
        <nav ref={list} className="lesson-toc course-outline" aria-label={messages.lesson.courseContents}>
            <a className="course-outline-title" href={'/learn/' + course.id}>
                {course.title}
            </a>
            {totalCount > 0 && <>
                <p>{messages.course.exerciseCount(completedCount, totalCount)}</p>
                <progress aria-label={messages.course.progressLabel} max={totalCount} value={completedCount}/>
            </>}
            <ol>
                {course.modules.map((module, index) => (
                    <li key={module.id}>
                        <strong>
                            {index + 1} {module.title}
                        </strong>
                        <ol>
                            {module.lessons.map(lesson => (
                                <li key={lesson.id} className={done.has(lesson.id) ? 'done' : undefined}>
                                    <a
                                        href={lessonPath(course.id, lesson.slug)}
                                        aria-current={lesson.id === lessonId ? 'page' : undefined}
                                    >
                                        {lesson.number} {lesson.title}
                                        {done.has(lesson.id) && (
                                            <span className="visually-hidden">, {messages.course.map.lessonDone}</span>
                                        )}
                                    </a>
                                </li>
                            ))}
                        </ol>
                    </li>
                ))}
            </ol>
        </nav>
    );
}