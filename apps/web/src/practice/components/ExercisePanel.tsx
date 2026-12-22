import {BookmarkToggle} from '../../learning/BookmarkToggle';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import type {PreviewExercise} from '../../learning/preview-content';
import type {SavedCheck} from '../hooks/useExerciseProgress';

export interface ExercisePanelProps {
    exercise?: PreviewExercise;
    lessonHref?: string;
    savedCheck?: SavedCheck;
    solutionVisible: boolean;
    solutionProgressLoaded: boolean;
    progressError: string | null;
    onRevealSolution: () => void;
    onHideSolution: () => void;
}

const demoTests = [
    {name: messages.practice.positiveNumbers, code: '19 + 23 → 42'},
    {name: messages.practice.zeroValues, code: '0 + 0 → 0'},
    {name: messages.practice.negativeNumbers, code: '-8 + 3 → -5'},
    {name: messages.practice.integerBounds, code: 'Min + Max → -1'},
];

export function ExercisePanel({
    exercise,
    lessonHref,
    savedCheck,
    solutionVisible,
    solutionProgressLoaded,
    progressError,
    onRevealSolution,
    onHideSolution,
}: ExercisePanelProps) {
    return (
        <>
            {exercise ? (
                <section className="page-heading">
                    <div>
                        <a href={lessonHref}>{messages.practice.backToLesson}</a>
                        <h1>{exercise.title}</h1>
                        <p>{exercise.statement}</p>
                    </div>
                </section>
            ) : (
                <section className="page-heading">
                    <div>
                        <div className="eyebrow">
                            <span className="eyebrow-line" /> {messages.practice.prototype}{' '}
                            <span className="tag">{messages.practice.phaseZero}</span>
                        </div>
                        <h1>{messages.practice.playgroundTitle}</h1>
                        <p>{messages.practice.playgroundDescription}</p>
                    </div>
                    <div className="heading-meta">
                        <span className="live-pulse" />
                        {messages.practice.executingLocally}
                    </div>
                </section>
            )}

            <div className="exercise-card panel">
                {exercise ? (
                    <>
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
                    </>
                ) : (
                    <>
                        <div className="card-topline">
                            <span className="task-badge">{messages.practice.demoTaskNumber}</span>
                            <span className="difficulty">
                                <i /> {messages.practice.easy}
                            </span>
                        </div>
                        <h2>{messages.practice.addNumbers}</h2>
                        <p className="task-copy">{messages.practice.addNumbersDescription}</p>
                        <div className="task-divider" />
                        <div className="section-caption">{messages.practice.checks}</div>
                        {demoTests.map(test => (
                            <div className="test-row" key={test.name}>
                                <span className="test-icon">✓</span>
                                <span>{test.name}</span>
                                <code>{test.code}</code>
                            </div>
                        ))}
                        <div className="hint-card">
                            <span>✦</span>
                            <div>
                                <strong>{messages.practice.hint}</strong>
                                <p>{messages.practice.additionHint}</p>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </>
    );
}
