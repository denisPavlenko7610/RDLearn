import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import type {RunnerResult, RunnerDiagnostic} from '../../learning/language-runner';

export interface ResultPanelProps {
    result: RunnerResult | null;
    busy: boolean;
    ready: boolean;
    startupFailed: boolean;
    runnerOrigin: string;
    canCheck: boolean;
    onNavigateToDiagnostic: (diagnostic: RunnerDiagnostic) => void;
    onConnectRunner: () => void;
    panel: 'task' | 'code' | 'result';
}

export function ResultPanel({
    result,
    busy,
    ready,
    startupFailed,
    runnerOrigin,
    canCheck,
    onNavigateToDiagnostic,
    onConnectRunner,
    panel,
}: ResultPanelProps) {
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
            {!ready && runnerOrigin && (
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
            {ready && !result && !busy && (
                <div className="output-empty">
                    <span className="prompt">›</span> {canCheck ? messages.practice.runOrCheckPrompt : messages.practice.runPrompt}
                </div>
            )}
            {busy && (
                <div className="output-empty">
                    <span className="spinner" /> {messages.practice.compiling}
                </div>
            )}
            {result && (
                <div className="result-body">
                    {result.stdout && <pre className="stdout">{result.stdout}</pre>}
                    {result.diagnostics.map((diagnostic, i) => (
                        <button
                            className="diagnostic"
                            key={i}
                            type="button"
                            aria-label={messages.practice.diagnosticLocation(
                                diagnostic.line,
                                diagnostic.column,
                            )}
                            onClick={() => onNavigateToDiagnostic(diagnostic)}
                        >
                            <strong>{diagnostic.id}</strong> {messages.practice.line} {diagnostic.line},{' '}
                            {messages.practice.column} {diagnostic.column}: {diagnostic.message}
                        </button>
                    ))}
                    {result.tests.map(test => (
                        <div className={`case-result ${test.passed ? 'pass' : 'fail'}`} key={test.name}>
                            <span>{test.passed ? '✓' : '×'}</span>
                            {test.name}
                            <code>
                                {test.error
                                    ? messages.practice.testError(test.error)
                                    : messages.practice.testExpected(test.expected, test.actual)}
                            </code>
                        </div>
                    ))}
                    {result.stderr && <pre className="stderr">{result.stderr}</pre>}
                    <div className="duration">
                        {result.durationMs} {messages.practice.milliseconds} ·{' '}
                        {messages.practice.resultStatuses[result.status]}
                    </div>
                </div>
            )}
        </section>
    );
}
