import {BookmarkToggle} from '../../learning/BookmarkToggle';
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
    return (
        <div className="exercise-card panel">
            <h2>{messages.practice.condition}</h2>
            <p className="task-copy">{exercise.statement}</p>
            <BookmarkToggle targetType="exercise" targetId={exercise.id} />
            <details>
                <summary>{messages.practice.hints}</summary>
                <ul>
                    {exercise.hints.map(hint => (
                        <li key={hint}>{hint}</li>
                    ))}
                </ul>
            </details>
            <Button
                className="solution-toggle"
                type="button"
                aria-expanded={solutionVisible}
                aria-controls="exercise-solution"
                disabled={!solutionProgressLoaded}
                onClick={solutionVisible ? onHideSolution : onRevealSolution}
            >
                {solutionVisible ? messages.practice.hideSolution : messages.practice.showSolution}
            </Button>
            <div id="exercise-solution" className="solution-answer" hidden={!solutionVisible}>
                <pre>
                    <code>{exercise.solution}</code>
                </pre>
            </div>
            <div className="task-divider" />
            <div aria-live="polite">
                <div>{messages.practice.xpForTask(savedCheck?.xp ?? 0)}</div>
                <div>{messages.practice.attempts(savedCheck?.attempts ?? 0)}</div>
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
