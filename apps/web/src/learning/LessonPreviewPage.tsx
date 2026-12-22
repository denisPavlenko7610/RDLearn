import {useEffect, useState} from 'react';
import {useProgressDatabase} from '../progress-provider';
import {messages} from '../locales/index.ts';
import {LessonProgressRepository} from '../infrastructure/progress/lesson-progress-repository';
import {getProgressStorageErrorMessage} from '../infrastructure/progress/storage-error';
import {BookmarkToggle} from './BookmarkToggle';
import {LessonTableOfContents} from './LessonTableOfContents';
import {exercisePath, type LessonPreview} from './preview-content';
import {SafeMarkdown} from './SafeMarkdown';
import {getVisibleLessonMarkdown} from './LessonBody';
import {readStoryEnabled} from './story-mode';

export function LessonPreviewPage({content}: {content: LessonPreview}) {
    const database = useProgressDatabase();
    const [progressError, setProgressError] = useState<string | null>(null);
    const [storyEnabled, setStoryEnabled] = useState(true);
    useEffect(() => {
        let active = true;
        void new LessonProgressRepository(database).recordOpened(content.id, content.revision).catch(error => {
            if (active) {
                setProgressError(getProgressStorageErrorMessage(error, messages.lesson.progressSaveError));
            }
        });
        return () => {
            active = false;
        };
    }, [database, content.id, content.revision]);
    useEffect(() => {
        setStoryEnabled(readStoryEnabled());
    }, []);
    const markdown = getVisibleLessonMarkdown(content.markdown, storyEnabled, messages.settings.storySectionHeading);

    return (
        <main className="lesson-preview">
            <nav aria-label={messages.lesson.navigation}>
                <a href="/learn">{messages.lesson.catalog}</a> ·{' '}
                <a href={'/learn/' + content.course.id}>{content.course.title}</a>
            </nav>
            {progressError && <p role="alert">{progressError}</p>}
            {content.status === 'draft' && <p>{messages.lesson.preview}</p>}
            <BookmarkToggle targetType="lesson" targetId={content.id} />
            <LessonTableOfContents markdown={markdown} />
            <article>
                <SafeMarkdown>{markdown}</SafeMarkdown>
            </article>
            <h2>{messages.lesson.exercises}</h2>
            <ul>
                {content.exercises.map(exercise => (
                    <li key={exercise.id}>
                        <a href={exercisePath(exercise)}>{exercise.title}</a>
                    </li>
                ))}
            </ul>
        </main>
    );
}
