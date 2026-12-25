import {useState} from 'react';
import {SafeMarkdown} from '../../learning/SafeMarkdown';
import {ByteDragon} from '../../components/ByteDragon';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import type {PreviewExercise} from '../../learning/preview-content';
import type {SavedCheck} from '../hooks/useExerciseProgress';

export function PracticeHeading({exercise, lessonHref}: {exercise?: PreviewExercise; lessonHref?: string}) {
    return (
        <section className="page-heading">
            <div>
                {exercise && <a href={lessonHref}>{messages.practice.backToLesson}</a>}
                <h1>{exercise?.title ?? messages.practice.playgroundTitle}</h1>
                {!exercise && <p>{messages.practice.playgroundDescription}</p>}
            </div>
        </section>
    );
}

export interface ExercisePanelProps {
    exercise: PreviewExercise;
    savedCheck?: SavedCheck;
    solutionVisible: boolean;
    solutionProgressLoaded: boolean;
    progressError: string | null;
    onRevealSolution: () => void;
    onHideSolution: () => void;
}

export function ExercisePanel({
    exercise,
    savedCheck,
    solutionVisible,
    solutionProgressLoaded,
    progressError,
    onRevealSolution,
    onHideSolution,
}: ExercisePanelProps) {
    const [shownHints, setShownHints] = useState(0);
    const attempts = savedCheck?.attempts ?? 0;
    const expectedStdout = exercise.tests[0]?.expectedStdout.replace(/\n$/, '');

    const replacedLines = [
        ...new Set(exercise.tests.flatMap(test => test.replace?.map(replacement => replacement.from) ?? [])),
    ];

    return (
        <div className="exercise-card panel">
            <ByteDragon solving />
            {exercise.purpose && (
                <p className="task-purpose">
                    <strong>{messages.practice.purpose}</strong> {exercise.purpose}
                </p>
            )}
            <h2>{messages.practice.condition}</h2>
            <div className="task-copy">
                <SafeMarkdown>{exercise.statement}</SafeMarkdown>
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
                <h3 id="task-help-title">{messages.practice.help}</h3>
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
                            disabled={shownHints >= exercise.hints.length}
                            onClick={() => setShownHints(count => count + 1)}
                        >
                            {shownHints < exercise.hints.length
                                ? messages.practice.nextHint(shownHints + 1, exercise.hints.length)
                                : messages.practice.noMoreHints}
                        </Button>
                    )}
                    <Button
                        aria-expanded={solutionVisible}
                        aria-controls="exercise-solution"
                        disabled={!solutionProgressLoaded}
                        onClick={solutionVisible ? onHideSolution : onRevealSolution}
                    >
                        {solutionVisible ? messages.practice.hideSolution : messages.practice.showSolution}
                    </Button>
                </div>
                <div id="exercise-solution" className="solution-answer" hidden={!solutionVisible}>
                    <pre>
                        <code>{exercise.solution}</code>
                    </pre>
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
