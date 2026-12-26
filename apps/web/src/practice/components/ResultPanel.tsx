import {useEffect, useRef} from 'react';
import {ProgramError} from '../../components/ProgramError';
import {Button} from '../../components/ui';
import {PauseOffer} from './PauseOffer';
import {StoryAfter} from './StoryAfter';
import {messages} from '../../locales/index.ts';
import type {NextStep} from '../../learning/journey/next-step';
import type {StoryLine} from '../../learning/content/preview-content';
import type {RunnerLanguage, RunnerResult, RunnerDiagnostic} from '../../../../../packages/runner-protocol/protocol.ts';
import type {CheckAward} from '../../learning/lessons/lesson-progress';

export interface ResultPanelProps {
    language?: RunnerLanguage;
    result: RunnerResult | null;
    busy: boolean;
    ready: boolean;
    startupFailed: boolean;
    /** The runner is downloaded only after the learner starts working with code. */
    requested: boolean;
    canCheck: boolean;
    /** Above one, the report tells the public test from the additional ones. */
    testCount?: number;
    onNavigateToDiagnostic: (diagnostic: RunnerDiagnostic) => void;
    onConnectRunner: () => void;
    panel: 'task' | 'code' | 'result';
    next?: Pick<NextStep, 'kind' | 'href' | 'title'>;
    awarded?: CheckAward;
    /** The story line of the lesson that this very check has completed. */
    storyAfter?: StoryLine;
    /** Set for the one passed check after which a break is offered. */
    offerPause?: boolean;
    /** The author's solution, shown for comparison only after the learner's own one has passed. */
    solution?: string;
    /** Set after several failed checks while the exercise still has a closed hint. */
    onOpenHint?: () => void;
}

export function ResultPanel({
    language = 'csharp',
    result,
    busy,
    ready,
    startupFailed,
    requested,
    canCheck,
    testCount = 0,
    onNavigateToDiagnostic,
    onConnectRunner,
    panel,
    next,
    awarded,
    storyAfter,
    offerPause = false,
    solution,
    onOpenHint,
}: ResultPanelProps) {
    const section = useRef<HTMLElement>(null);

    // The pressed button is replaced while the code runs, so the focus would be lost and Tab would start from the top.
    useEffect(() => {
        const output = section.current;
        if (!result || !output) return;
        if (!document.activeElement || document.activeElement === document.body) output.focus({preventScroll: true});
        output.scrollIntoView({block: 'nearest'});
    }, [result]);

    const failedInput = result?.tests.find(test => !test.passed)?.input;

    return (
        <section
            ref={section}
            id="practice-output"
            className="output-panel panel"
            data-panel={panel}
            aria-label={messages.practice.result}
            aria-live="polite"
            tabIndex={-1}
        >
            <div className="output-header">
                <div>
                    <span className="terminal-icon">›_</span>
                    <strong>{messages.practice.result}</strong>
                </div>
                {(busy || result) && (
                    <span
                        className={`result-state ${result?.status === 'passed' || result?.status === 'success' ? 'success' : ''}`}
                    >
                        {busy ? messages.practice.running : result && messages.practice.resultStatuses[result.status]}
                    </span>
                )}
            </div>
            {requested && !ready && (
                <div className="output-empty">
                    {startupFailed ? (
                        <>
                            {messages.practice.runnerLoadError(language)}
                            <Button onClick={onConnectRunner}>{messages.practice.retryRunner}</Button>
                        </>
                    ) : (
                        messages.practice.runnerLoading(language)
                    )}
                </div>
            )}
            {!result && !busy && !startupFailed && (
                <div className="output-intro">
                    <p>{messages.practice.beforeFirstRun.intro}</p>
                    <ul>
                        {canCheck && <li>{messages.practice.beforeFirstRun.check}</li>}
                        {!canCheck && <li>{messages.practice.beforeFirstRun.run}</li>}
                        <li>{messages.practice.beforeFirstRun.errors(language)}</li>
                    </ul>
                </div>
            )}
            {busy && ready && (
                <div className="output-empty">
                    <span className="spinner" />{' '}
                    {language === 'python' ? messages.practice.running : messages.practice.compiling}
                </div>
            )}
            {result && (
                <div className="result-body">
                    {result.status === 'passed' && (
                        <div className="task-passed">
                            <strong>{messages.practice.taskPassed}</strong>
                            {awarded && awarded.exercise + awarded.lesson + awarded.module > 0 && (
                                <span>
                                    {messages.practice.awarded(awarded.exercise, awarded.lesson, awarded.module)}
                                </span>
                            )}
                        </div>
                    )}
                    {result.status === 'failed-tests' && (
                        <p>
                            {failedInput === undefined
                                ? messages.practice.taskFailed
                                : messages.practice.otherInputFailed}
                        </p>
                    )}
                    {result.changedInput && (
                        <>
                            <p>{messages.practice.restoreInput}</p>
                            <pre className="stdout">{result.changedInput}</pre>
                        </>
                    )}
                    {result.tests.every(test => test.passed) && result.stdout && (
                        <>
                            <h3 className="case-kind">{messages.practice.programOutput}</h3>
                            <pre className="stdout">{result.stdout}</pre>
                        </>
                    )}
                    {result.diagnostics.map((diagnostic, i) => (
                        <button
                            className="diagnostic"
                            key={i}
                            type="button"
                            aria-label={messages.practice.diagnosticLocation(diagnostic.line, diagnostic.column)}
                            onClick={() => onNavigateToDiagnostic(diagnostic)}
                        >
                            <strong>{diagnostic.id}</strong> {messages.practice.line} {diagnostic.line},{' '}
                            {messages.practice.column} {diagnostic.column}: {diagnostic.message}
                        </button>
                    ))}
                    {result.tests
                        .filter(test => !test.passed)
                        .map(test => (
                            <div key={test.name}>
                                {testCount > 1 && (
                                    <h3 className="case-kind">
                                        {test.input ? messages.practice.additionalTest : messages.practice.publicTest}
                                    </h3>
                                )}
                                <div className="case-result">
                                    {test.input && (
                                        <div>
                                            {messages.practice.input}
                                            <pre>{test.input}</pre>
                                        </div>
                                    )}
                                    {test.error ? (
                                        messages.practice.testError(test.error)
                                    ) : (
                                        <>
                                            <div>
                                                {messages.practice.expected}
                                                <pre>{test.expected}</pre>
                                            </div>
                                            <div>
                                                {messages.practice.actual}
                                                <pre>{test.actual || messages.practice.noOutput}</pre>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))}
                    {testCount > 1 && result.tests.some(test => !test.passed && !test.input) && (
                        <p>{messages.practice.additionalNotRun}</p>
                    )}
                    <ProgramError result={result} />
                    {onOpenHint && result.status !== 'passed' && (
                        <Button onClick={onOpenHint}>{messages.practice.openHint}</Button>
                    )}
                    {result.status === 'passed' && solution && (
                        <details key={result.id} className="compare-solution">
                            <summary>{messages.practice.compareSolution}</summary>
                            <p>{messages.practice.compareSolutionNote}</p>
                            <pre>
                                <code>{solution}</code>
                            </pre>
                        </details>
                    )}
                    {result.status === 'passed' && storyAfter && <StoryAfter line={storyAfter} />}
                    {result.status === 'passed' && next && !offerPause && (
                        <a className="button-primary result-next" href={next.href}>
                            {messages.practice.nextStep[next.kind](next.title)}
                        </a>
                    )}
                    {result.status === 'passed' && offerPause && !busy && <PauseOffer key={result.id} next={next} />}
                    <div className="duration">
                        {result.durationMs} {messages.practice.milliseconds}
                    </div>
                </div>
            )}
        </section>
    );
}
