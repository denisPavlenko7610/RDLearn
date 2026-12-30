import {useEffect, useMemo, useState} from 'react';
import {trackEvent} from '../../infrastructure/analytics/analytics';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {Icon} from '../../components/Icon';
import {useCompanion, useCompanionLesson} from '../../components/companions/companion-context';
import {NextStepCard} from '../../components/NextStepCard';
import {Page} from '../../components/Page';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import {LessonProgressRepository} from '../../infrastructure/progress/lesson-progress-repository';
import {getProgressStorageErrorMessage} from '../../infrastructure/progress/storage-error';
import {BookmarkToggle} from '../bookmarks/BookmarkToggle';
import {CourseOutline} from './CourseOutline';
import {RenRepair} from './activities/RenRepair';
import {LessonArticle} from './LessonArticle';
import {LessonTableOfContents} from './LessonTableOfContents';
import {readReturnLesson} from './lesson-return';
import {exercisesStepId, findHidden, getLessonPlan} from './lesson-steps';
import {IntroductionOffer} from '../journey/IntroductionOffer';
import {exercisePath, type LessonPreview} from '../content/preview-content';
import {lessonInLanguage, listLessonLanguages, useCourseLanguage} from '../content/course-language.ts';
import {LanguageChoice} from '../content/LanguageChoice';
import {runnerLanguages} from '../../../../../packages/runner-protocol/languages.ts';
import {getVisibleLessonMarkdown} from './LessonBody';
import {readStoryEnabled} from '../story/story-mode';
import {useLessonSteps} from './useLessonSteps';
import {useNextStep} from '../journey/useNextStep';
import {sceneOfModule} from '../story/scene';
import type {CompanionName} from '../story/companion-talk';
import './lesson-page.css';

const introPortraits: Readonly<Partial<Record<string, CompanionName>>> = {
    'cs-lesson-001': 'mira',
    'cs-lesson-002': 'ren',
    'cs-lesson-003': 'iona',
    'cs-lesson-004': 'ren',
    'cs-lesson-005': 'kai',
};

export function LessonPreviewPage({content: ownContent}: {content: LessonPreview}) {
    const [chosenLanguage, chooseLanguage] = useCourseLanguage();
    const content = useMemo(() => lessonInLanguage(ownContent, chosenLanguage), [ownContent, chosenLanguage]);
    const database = useProgressDatabase();
    const [progressError, setProgressError] = useState<string | null>(null);
    // The step depends on this lesson being the last opened one, so it waits for the record.
    const [openedLesson, setOpenedLesson] = useState<string>();
    const nextStep = useNextStep(content.course.id, openedLesson);
    const [storyEnabled] = useState(readStoryEnabled);
    const [stopped, setStopped] = useState(false);
    const returnLesson = readReturnLesson(content);
    const returnLink = returnLesson && (
        <a className="button-secondary lesson-return" href={returnLesson.href}>
            ← {messages.lesson.returnTo(returnLesson.title)}
        </a>
    );
    const tellCompanion = useCompanion();
    useCompanionLesson(content.id, content.course.id);
    useEffect(() => trackEvent({name: 'lesson_open', id: content.id}), [content.id]);
    useEffect(() => {
        let active = true;
        void new LessonProgressRepository(database)
            .recordOpened(content.id, content.revision)
            .then(() => {
                if (active) setOpenedLesson(content.id);
            })
            .catch(error => {
                if (active) {
                    setProgressError(getProgressStorageErrorMessage(error, messages.lesson.progressSaveError));
                }
            });
        return () => {
            active = false;
        };
    }, [database, content.id, content.revision]);
    const markdown = getVisibleLessonMarkdown(content.markdown, storyEnabled, messages.settings.storySectionHeading);
    const plan = useMemo(() => getLessonPlan(markdown), [markdown]);
    const {steps, chapters} = plan;
    const {current, chapter, shown, whole, saveError, next, showChapter, showWhole} = useLessonSteps(content.id, plan);
    const finished = shown === steps.length - 1;
    const hiddenSteps = useMemo(
        () => (whole ? new Set<string>() : findHidden(plan, chapter, current)),
        [chapter, current, plan, whole],
    );
    const stopForToday = (
        <>
            <Button onClick={() => setStopped(true)}>{messages.lesson.stop}</Button>
            <p className="lesson-stopped" role="status">
                {stopped && (progressError || saveError ? messages.lesson.stoppedUnsaved : messages.lesson.stopped)}
            </p>
        </>
    );

    return (
        <Page
            className="lesson-preview"
            scene={sceneOfModule(content.module?.id)}
            crumbs={[
                {label: messages.lesson.catalog, href: '/learn'},
                {label: content.course.title, href: '/learn/' + content.course.id},
                {label: content.title},
            ]}
        >
            <div className="lesson-toolbar">
                {content.module && content.number && (
                    <span className="lesson-position">
                        {messages.lesson.position(content.number, content.module.title)}
                        {content.minutes !== undefined && ` · ${messages.course.duration(content.minutes)}`}
                    </span>
                )}
                <BookmarkToggle targetType="lesson" targetId={content.id} />
                <Button onClick={() => showWhole(!whole)}>
                    {whole ? messages.lesson.steps.showSteps : messages.lesson.steps.showWhole}
                </Button>
            </div>
            <LanguageChoice
                languages={listLessonLanguages(ownContent)}
                value={content.language ?? ''}
                onChange={chooseLanguage}
            />
            {content.language && !ownContent.languages && chosenLanguage && chosenLanguage !== content.language && (
                <p className="lesson-position">
                    {messages.lesson.onlyInLanguage(runnerLanguages[content.language].name)}
                </p>
            )}
            {returnLink}
            {progressError && <p role="alert">{progressError}</p>}
            {content.number === '1.1' && <IntroductionOffer courseId={content.course.id} />}
            <div className="lesson-aside">
                {whole && <LessonTableOfContents markdown={markdown} />}
                <CourseOutline courseId={content.course.id} lessonId={content.id} />
            </div>
            <LessonArticle
                key={content.language}
                markdown={markdown}
                hiddenSteps={hiddenSteps}
                storyPortrait={storyEnabled ? introPortraits[content.id] : undefined}
            >
                {(whole || finished) && content.next && content.course.id === 'csharp-basic' && (
                    <RenRepair key={content.id} lessonId={content.id} />
                )}
            </LessonArticle>
            {!whole && (
                <div className="lesson-steps">
                    <p>
                        {messages.lesson.steps.progress(shown + 1, steps.length)}
                        <span>{messages.lesson.steps.chapter(chapter + 1, chapters.length)}</span>
                    </p>
                    <div className="lesson-steps-bar">
                        {chapters.map(({id, title, first, last}, index) => (
                            <button
                                key={id}
                                type="button"
                                aria-label={messages.lesson.steps.openChapter(
                                    index + 1,
                                    title ?? messages.lesson.exercises,
                                )}
                                title={title ?? messages.lesson.exercises}
                                aria-current={index === chapter ? 'step' : undefined}
                                disabled={first > current}
                                style={{flexGrow: last - first + 1}}
                                onClick={() => showChapter(index)}
                            >
                                <progress
                                    max={last - first + 1}
                                    value={Math.max(0, Math.min(current, last) - first + 1)}
                                />
                            </button>
                        ))}
                    </div>
                    <div className="lesson-steps-actions">
                        {chapter > 0 && (
                            <Button onClick={() => showChapter(chapter - 1)}>{messages.lesson.steps.back}</Button>
                        )}
                        {!finished && (
                            <Button
                                variant="primary"
                                onClick={() => {
                                    next();
                                    if (shown === chapters[chapter].last) tellCompanion({type: 'step'});
                                }}
                            >
                                {messages.lesson.steps.next}
                            </Button>
                        )}
                    </div>
                    {saveError && <p role="alert">{saveError}</p>}
                </div>
            )}
            <div className="lesson-finish" hidden={!whole && !finished}>
                {content.exercises.length > 0 && (
                    <section className="lesson-exercises" aria-labelledby={exercisesStepId}>
                        <h2 id={exercisesStepId} tabIndex={-1}>
                            {messages.lesson.exercises}
                        </h2>
                        <p>{messages.lesson.exercisesHint}</p>
                        <ol className="row-list">
                            {content.exercises.map((exercise, index) => (
                                <li key={exercise.id}>
                                    <span className="row-marker" aria-hidden="true">
                                        {index + 1}
                                    </span>
                                    <a href={exercisePath(exercise)}>
                                        {exercise.title}
                                        {exercise.requestedBy && (
                                            <small className="row-note">
                                                {messages.lesson.requestedBy(
                                                    messages.companions.crew[exercise.requestedBy].name,
                                                )}
                                            </small>
                                        )}
                                    </a>
                                    <span className="row-meta">
                                        {messages.practiceCatalog.difficultyLabels[exercise.difficulty]}
                                    </span>
                                    <Icon name="arrow" size={18} />
                                </li>
                            ))}
                        </ol>
                    </section>
                )}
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
                {content.deeper && (
                    <section className="lesson-exercises" aria-labelledby="deeper-title">
                        <h2 id="deeper-title">{messages.lesson.deeper}</h2>
                        <ul className="row-list">
                            <li>
                                <a href={content.deeper.href}>
                                    {content.deeper.title}
                                    <small className="row-note">{content.deeper.question}</small>
                                </a>
                                <Icon name="arrow" size={18} />
                            </li>
                        </ul>
                    </section>
                )}
                {returnLink}
                {content.relatedLessons && content.relatedLessons.length > 0 && (
                    <section className="lesson-exercises" aria-labelledby="related-lessons-title">
                        <h2 id="related-lessons-title">{messages.lesson.relatedLessons}</h2>
                        <ul className="row-list">
                            {content.relatedLessons.map(({href, title}) => (
                                <li key={href}>
                                    <a href={href}>{title}</a>
                                    <Icon name="arrow" size={18} />
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
                {nextStep.status === 'ready' && nextStep.step ? (
                    <NextStepCard className="lesson-next-step" step={nextStep.step}>
                        {stopForToday}
                    </NextStepCard>
                ) : (
                    <div className="card next-step lesson-next-step">{stopForToday}</div>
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
            </div>
        </Page>
    );
}
