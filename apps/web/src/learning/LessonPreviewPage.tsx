import {useEffect, useState} from 'react';
import {useProgressDatabase} from '../progress-provider';
import {Icon} from '../components/Icon';
import {Page} from '../components/Page';
import {messages} from '../locales/index.ts';
import {LessonProgressRepository} from '../infrastructure/progress/lesson-progress-repository';
import {getProgressStorageErrorMessage} from '../infrastructure/progress/storage-error';
import {BookmarkToggle} from './BookmarkToggle';
import {LessonArticle} from './LessonArticle';
import {LessonTableOfContents} from './LessonTableOfContents';
import {exercisePath, type LessonPreview} from './preview-content';
import {getVisibleLessonMarkdown} from './LessonBody';
import {readStoryEnabled} from './story-mode';
import './lesson-page.css';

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
        <Page
            className="lesson-preview"
            crumbs={[
                {label: messages.lesson.catalog, href: '/learn'},
                {label: content.course.title, href: '/learn/' + content.course.id},
                {label: content.title},
            ]}
        >
            <div className="lesson-toolbar">
                {content.module && content.position && content.lessonCount && (
                    <span className="lesson-position">
                        {messages.lesson.position(content.module.title, content.position, content.lessonCount)}
                    </span>
                )}
                {content.status === 'draft' && <span className="badge badge-preview">{messages.lesson.preview}</span>}
                <BookmarkToggle targetType="lesson" targetId={content.id} />
            </div>
            {progressError && <p role="alert">{progressError}</p>}
            <LessonTableOfContents markdown={markdown} />
            <LessonArticle markdown={markdown} />
            <section className="lesson-exercises" aria-labelledby="lesson-exercises-title">
                <h2 id="lesson-exercises-title">{messages.lesson.exercises}</h2>
                <p>{messages.lesson.exercisesHint}</p>
                <ol className="row-list">
                    {content.exercises.map((exercise, index) => (
                        <li key={exercise.id}>
                            <span className="row-marker" aria-hidden="true">
                                {index + 1}
                            </span>
                            <a href={exercisePath(exercise)}>{exercise.title}</a>
                            <span className="row-meta">
                                {messages.practiceCatalog.difficultyLabels[exercise.difficulty]}
                            </span>
                            <Icon name="arrow" size={18} />
                        </li>
                    ))}
                </ol>
            </section>
            {content.articles && content.articles.length > 0 && (
                <section className="lesson-exercises" aria-labelledby="lesson-articles-title">
                    <h2 id="lesson-articles-title">{messages.lesson.articles}</h2>
                    <p>{messages.lesson.articlesHint}</p>
                    <ul className="row-list">
                        {content.articles.map(article => (
                            <li key={article.href}>
                                <a href={article.href}>{article.title}</a>
                                <Icon name="arrow" size={18} />
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {(content.previous || content.next) && (
                <nav className="lesson-navigation" aria-label={messages.lesson.lessonNavigation}>
                    {content.previous && (
                        <a className="button-secondary" href={content.previous.href}>
                            ← {content.previous.title}
                        </a>
                    )}
                    {content.next && (
                        <a className="button-secondary lesson-navigation-next" href={content.next.href}>
                            {content.next.title} →
                        </a>
                    )}
                </nav>
            )}
        </Page>
    );
}
