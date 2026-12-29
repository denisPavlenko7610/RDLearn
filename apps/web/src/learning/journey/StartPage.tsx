import {useEffect, useRef, useState} from 'react';
import {CharacterArt} from '../../components/companions/CharacterArt';
import {Button} from '../../components/ui';
import {sessionLengths, StartRepository, type StartAnswers} from '../../infrastructure/progress/start-repository';
import {getProgressStorageErrorMessage} from '../../infrastructure/progress/storage-error';
import {messages} from '../../locales/index.ts';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {LessonArticle} from '../lessons/LessonArticle';
import {moduleCheckPath, planModuleCheck} from '../review/module-check';
import {firstLessonPath, introductionCourseId, type CoursePackage} from '../content/preview-content';
import {KnownPicker} from './KnownPicker';
import {fetchCourse} from './useNextStep';
import {readStoryEnabled, saveStoryEnabled} from '../story/story-mode';
import '../lessons/lesson-page.css';
import './start-page.css';

const screenCount = 4;
const lastScreen = screenCount - 1;

/** Four short screens before the first lesson. It has no shell, so nothing else asks for attention. */
export function StartPage({course}: {course: CoursePackage}) {
    const database = useProgressDatabase();
    const [screen, setScreen] = useState(0);
    const [answers, setAnswers] = useState<StartAnswers>({});
    const [storyEnabled, setStoryEnabled] = useState(readStoryEnabled);
    const [saveError, setSaveError] = useState<string | null>(null);
    const heading = useRef<HTMLHeadingElement>(null);
    const shownScreen = useRef(0);
    const text = messages.start;
    const lessonHref = firstLessonPath(course);
    const isNew = answers.experience === 'new';
    const checkModule = course.modules[0] && planModuleCheck(course.modules[0]) ? course.modules[0] : undefined;
    const otherLanguageHref = checkModule ? moduleCheckPath(course.id, checkModule.id) : '/learn/' + course.id;

    useEffect(() => {
        document.title = text.documentTitle;
    }, [text]);

    useEffect(() => {
        let active = true;
        void new StartRepository(database)
            .read()
            .then(saved => {
                if (active) setAnswers(current => ({...saved, ...current}));
            })
            .catch(() => {
                // Without saved answers the screens simply start empty.
            });
        return () => {
            active = false;
        };
    }, [database]);

    // A new screen starts from its heading, for the keyboard and for screen readers.
    useEffect(() => {
        if (shownScreen.current === screen) return;
        shownScreen.current = screen;
        heading.current?.focus();
    }, [screen]);

    function save(change: StartAnswers) {
        setAnswers(current => ({...current, ...change}));
        return new StartRepository(database)
            .save(change)
            .catch(error => setSaveError(getProgressStorageErrorMessage(error, text.saveError)));
    }

    /** Marks the introduction as seen and leaves; a failed save must not keep the learner here. */
    async function leave(href: string) {
        await save({done: true});
        window.history.pushState(null, '', href);
        window.dispatchEvent(new PopStateEvent('popstate'));
    }

    async function openIntroduction() {
        const href = await fetchCourse(introductionCourseId)
            .then(firstLessonPath)
            .catch(() => '/learn/' + introductionCourseId);
        await leave(href);
    }

    return (
        <main className="start-page">
            <div className="start-top">
                <div className="start-progress">
                    <p>{text.progress(screen + 1, screenCount)}</p>
                    <div aria-hidden="true">
                        {text.titles.map((title, index) => (
                            <span key={title} className={index <= screen ? 'done' : undefined} />
                        ))}
                    </div>
                </div>
                <Button onClick={() => void (isNew ? openIntroduction() : leave(lessonHref))}>{text.skip}</Button>
            </div>

            <section className="card start-card" aria-labelledby="start-title">
                <h1 id="start-title" ref={heading} tabIndex={-1}>
                    {text.titles[screen]}
                </h1>

                {screen === 0 && (
                    <>
                        <CharacterArt name="mira" mood="happy" />
                        <p>{text.greeting}</p>
                    </>
                )}

                {screen === 1 && (
                    <>
                        <div className="start-say">
                            <CharacterArt name="mira" mood="happy" />
                            <p>{text.answerHint}</p>
                        </div>
                        <KnownPicker answers={answers} onChange={change => void save(change)} />
                    </>
                )}

                {screen === 2 && (
                    <>
                        <fieldset className="start-choice">
                            <legend>{text.minutesQuestion}</legend>
                            {sessionLengths.map(minutes => (
                                <label key={minutes}>
                                    <input
                                        type="radio"
                                        name="minutes"
                                        checked={answers.minutes === minutes}
                                        onChange={() => void save({minutes})}
                                    />
                                    {text.minutes(minutes)}
                                </label>
                            ))}
                        </fieldset>
                        <fieldset className="start-choice start-choice-wide">
                            <legend>{messages.settings.story}</legend>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={storyEnabled}
                                    onChange={event => {
                                        setStoryEnabled(event.currentTarget.checked);
                                        saveStoryEnabled(event.currentTarget.checked);
                                    }}
                                />
                                {messages.settings.storyEnabled}
                            </label>
                            <p>{text.storyHint}</p>
                        </fieldset>
                    </>
                )}

                {/* Mounted from the start, so the runner loads once and the edited code stays. */}
                <div hidden={screen !== lastScreen}>
                    <p>{text.programHint}</p>
                    <LessonArticle markdown={'```csharp run\n' + text.program + '\n```'} preload={screen > 0} />
                </div>

                {saveError && <p role="alert">{saveError}</p>}

                <div className="start-actions">
                    {screen > 0 && <Button onClick={() => setScreen(screen - 1)}>{text.back}</Button>}
                    {screen < lastScreen ? (
                        <Button variant="primary" onClick={() => setScreen(screen + 1)}>
                            {text.next}
                        </Button>
                    ) : (
                        <>
                            {isNew && (
                                <Button variant="primary" onClick={() => void openIntroduction()}>
                                    {text.toIntroduction}
                                </Button>
                            )}
                            <Button onClick={() => void leave(lessonHref)}>{text.toLesson}</Button>
                            {answers.experience === 'other-language' && (
                                <Button onClick={() => void leave(otherLanguageHref)}>
                                    {checkModule ? text.toCheck : text.toCourse}
                                </Button>
                            )}
                        </>
                    )}
                </div>
            </section>
        </main>
    );
}
