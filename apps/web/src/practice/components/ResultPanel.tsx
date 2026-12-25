import {ProgramError} from '../../components/ProgramError';
import {Button} from '../../components/ui';
import {PauseOffer} from './PauseOffer';
import {messages} from '../../locales/index.ts';
import type {NextStep} from '../../learning/next-step';
import type {RunnerResult, RunnerDiagnostic} from '../../learning/language-runner';
import type {CheckAward} from '../../learning/lesson-progress';

export interface ResultPanelProps {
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
    /** Set for the one passed check after which a break is offered. */
    offerPause?: boolean;
}

export function ResultPanel({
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
    offerPause = false,
}: ResultPanelProps) {
    const failedInput = result?.tests.find(test => !test.passed)?.input;

    return (
        <section id="practice-output" className="output-panel panel" data-panel={panel} aria-live="polite">
            <div className="output-header">
                <div>
                    <span className="terminal-icon">›_</span>
                    <strong>{messages.practice.result}</strong>
                </div>
                <span
                    className={`result-state ${result?.status === 'passed' || result?.status === 'success' ? 'success' : ''}`}
                >
                    {busy
                        ? messages.practice.running
                        : result
                          ? messages.practice.resultStatuses[result.status]
                          : messages.practice.waiting}
                </span>
            </div>
            {requested && !ready && (
                <div className="output-empty">
                    {startupFailed ? (
                        <>
                            {messages.practice.runnerLoadError}
                            <Button onClick={onConnectRunner}>{messages.practice.retryRunner}</Button>
                        </>
                    ) : (
                        messages.practice.runnerLoading
                    )}
                </div>
            )}
            {(ready || !requested) && !result && !busy && (
                <div className="output-empty">
                    <span className="prompt">›</span>{' '}
                    {canCheck ? messages.practice.runOrCheckPrompt : messages.practice.runPrompt}
                </div>
            )}
            {busy && ready && (
                <div className="output-empty">
                    <span className="spinner" /> {messages.practice.compiling}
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
                            {next && !offerPause && (
                                <a className="button-primary" href={next.href}>
                                    {messages.practice.nextStep[next.kind](next.title)}
                                </a>
                            )}
                        </div>
                    )}
                    {result.status === 'passed' && offerPause && !busy && <PauseOffer key={result.id} next={next} />}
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
                        <pre className="stdout">{result.stdout}</pre>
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
                    <div className="duration">
                        {result.durationMs} {messages.practice.milliseconds} ·{' '}
                        {messages.practice.resultStatuses[result.status]}
                    </div>
                </div>
            )}
        </section>
    );
}
