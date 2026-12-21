import {useEffect, useMemo, useState} from 'react';
import {useProgressDatabase} from '../progress-provider';
import {lessonPath, type CoursePreview} from './preview-content';

export function CoursePage({course}: {course: CoursePreview}) {
    const database = useProgressDatabase();
    const ids = useMemo(() => [...new Set(course.modules.flatMap(module =>
        module.lessons.flatMap(lesson => lesson.exercises.map(exercise => exercise.id)),
    ))], [course]);
    const [completed, setCompleted] = useState<Set<string>>();
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        void database.exerciseProgress.bulkGet(ids).then(records => {
            if (active) setCompleted(new Set(records.flatMap(record =>
                record?.completedAt === undefined ? [] : [record.exerciseId],
            )));
        }).catch(() => { if (active) setFailed(true); });
        return () => { active = false; };
    }, [database, ids]);

    return (
        <main className="lesson-preview">
            <nav aria-label="Навигация"><a href="/learn">Каталог курсов</a></nav>
            <h1>{course.title}</h1>
            <p>Предпросмотр курса</p>
            <p role="status">{failed ? 'Не удалось загрузить прогресс' : completed
                ? `Выполнено заданий: ${completed.size} из ${ids.length}`
                : 'Загрузка прогресса…'}</p>
            {course.modules.map(module => (
                <section key={module.id}>
                    <h2>{module.title}</h2>
                    <ul>{module.lessons.map(lesson => (
                        <li key={lesson.id}><a href={lessonPath(course.id, lesson.slug)}>{lesson.title}</a></li>
                    ))}</ul>
                </section>
            ))}
        </main>
    );
}
