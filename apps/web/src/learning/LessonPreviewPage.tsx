import {useEffect} from 'react';
import Markdown from 'react-markdown';
import {useProgressDatabase} from '../progress-provider';
import {LessonProgressRepository} from '../infrastructure/progress/lesson-progress-repository';
import {exercisePath, type LessonPreview} from './preview-content';

export function LessonPreviewPage({content}: {content: LessonPreview}) {
    const database = useProgressDatabase();
    useEffect(() => {
        void new LessonProgressRepository(database).recordOpened(content.id, content.revision).catch(console.error);
    }, [database, content.id, content.revision]);

    return (
        <main className="lesson-preview">
            <nav aria-label="Навигация">
                <a href="/learn">Каталог</a> · <a href={'/learn/' + content.course.id}>{content.course.title}</a>
            </nav>
            {content.status === 'draft' && <p>Предпросмотр урока</p>}
            <article><Markdown skipHtml>{content.markdown}</Markdown></article>
            <h2>Задания</h2>
            <ul>{content.exercises.map(exercise =>
                <li key={exercise.id}><a href={exercisePath(exercise)}>{exercise.title}</a></li>,
            )}</ul>
        </main>
    );
}
