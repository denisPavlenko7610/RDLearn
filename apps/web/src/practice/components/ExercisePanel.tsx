import {isRunnerLanguage, type RunnerLanguage} from '../../../../../packages/runner-protocol/languages.ts';
import {alignOutput} from '../database/align-output';
import {DatabaseTables} from '../database/DatabaseTables';
import {SafeMarkdown} from '../../learning/content/SafeMarkdown';
import {ByteDragon} from '../../components/companions/ByteDragon';
import {Button} from '../../components/ui';
import {readStoryEnabled} from '../../learning/story/story-mode';
import {StoryAfter} from './StoryAfter';
import {messages} from '../../locales/index.ts';
import type {PreviewExercise} from '../../learning/content/preview-content';
import type {SavedCheck} from '../hooks/useExerciseProgress';

export function PracticeHeading({
    exercise,
    lessonHref,
    language = 'csharp',
}: {
    exercise?: PreviewExercise;
    lessonHref?: string;
    language?: RunnerLanguage;
}) {
    return (
        <section className="page-heading">
            <div>
                {exercise && <a href={lessonHref}>{messages.practice.backToLesson}</a>}
                <h1>{exercise?.title ?? messages.practice.playgroundTitle(language)}</h1>
                {!exercise && <p>{messages.practice.playgroundDescription(language)}</p>}
            </div>
        </section>
    );
}

export interface ExercisePanelProps {
    exercise: PreviewExercise;
    savedCheck?: SavedCheck;
    hintProgressLoaded: boolean;
    progressError: string | null;
    shownHints: number;
    onShowHint: () => void;
}

export function ExercisePanel({
    exercise,
    savedCheck,
    hintProgressLoaded,
    progressError,
    shownHints,
    onShowHint,
}: ExercisePanelProps) {
    const attempts = savedCheck?.attempts ?? 0;
    const {expectedStdout: publicStdout = '', query: checkQuery, requests} = exercise.tests[0] ?? {};
    const expectedStdout = alignOutput(
        publicStdout.replace(/\n$/, ''),
        isRunnerLanguage(exercise.language) ? exercise.language : 'csharp',
    );

    const replacedLines = [
        ...new Set(exercise.tests.flatMap(test => test.replace?.map(replacement => replacement.from) ?? [])),
    ];

    return (
        <div className="exercise-card panel">
            {exercise.request && readStoryEnabled() && <StoryAfter line={exercise.request} />}
            <ByteDragon solving />
            {exercise.purpose && (
                <p className="task-purpose">
                    <strong>{messages.practice.purpose}</strong> {exercise.purpose}
                </p>
            )}
            <h2>{messages.practice.condition}</h2>
            <div className="task-copy">
                <SafeMarkdown>{exercise.statement}</SafeMarkdown>
                {exercise.database && (
                    <DatabaseTables source={exercise.database} title={messages.practice.databaseTables} />
                )}
                {checkQuery && (
                    <>
                        <p>{messages.practice.checkQuery}</p>
                        <pre>{checkQuery}</pre>
                    </>
                )}
                {requests && (
                    <>
                        <h3>{messages.practice.requests}</h3>
                        <pre>{requests}</pre>
                    </>
                )}
                {expectedStdout && (
                    <>
                        <h3>{messages.practice.expectedOutput}</h3>
                        <pre>{expectedStdout}</pre>
                    </>
                )}
                {replacedLines.length > 0 && (
                    <>
                        <p>{messages.practice.otherInputs}</p>
                        <pre>{replacedLines.join('\n')}</pre>
                    </>
                )}
            </div>
            <section className="task-help" aria-labelledby="task-help-title">
                <h3 id="task-help-title" tabIndex={-1}>
                    {messages.practice.help}
                </h3>
                <p>{messages.practice.helpNote}</p>
                <ol aria-live="polite">
                    {exercise.hints.slice(0, shownHints).map(hint => (
                        <li key={hint}>
                            <SafeMarkdown>{hint}</SafeMarkdown>
                        </li>
                    ))}
                </ol>
                <div className="task-help-actions">
                    {exercise.hints.length > 0 && (
                        <Button
                            disabled={!hintProgressLoaded || shownHints >= exercise.hints.length}
                            onClick={onShowHint}
                        >
                            {shownHints < exercise.hints.length
                                ? messages.practice.nextHint(shownHints + 1, exercise.hints.length)
                                : messages.practice.noMoreHints}
                        </Button>
                    )}
                </div>
            </section>
            {attempts > 0 && <div className="task-divider" />}
            <div aria-live="polite">
                {attempts > 0 && (
                    <>
                        <div>{messages.practice.xpForTask(savedCheck?.xp ?? 0)}</div>
                        <div>{messages.practice.attempts(attempts)}</div>
                    </>
                )}
                {savedCheck?.latest && (
                    <p>
                        {messages.practice.latestSavedCheck}{' '}
                        {messages.practice.resultStatuses[savedCheck.latest.status]}
                        {savedCheck.latest.testResult &&
                            ` · ${savedCheck.latest.testResult.passedTests}/${savedCheck.latest.testResult.totalTests}`}
                    </p>
                )}
                {progressError && <p role="alert">{progressError}</p>}
            </div>
        </div>
    );
}
