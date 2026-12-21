import {lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {createDebouncedSave} from './infrastructure/progress/debounced-save';
import {useProgressDatabase} from './progress-provider';
import {DraftRepository} from './infrastructure/progress/draft-repository';
import {loadLessonCheck, markExerciseSolutionViewed, saveLessonCheck} from './learning/lesson-progress';
import {confirmSourceReset} from './learning/source-reset';
import {isCurrentRunnerResponse} from './learning/runner-response';
import type {RunnerAction, RunnerDiagnostic, RunnerResult} from './learning/language-runner';
import type {DiagnosticPosition} from './learning/editor-navigation';
import {isRunnerMessage, runnerChannel} from './learning/runner-protocol';
import type {PreviewExercise} from './learning/preview-content';
import type {ExerciseAttempt} from './infrastructure/progress/database';
import {readEditorFontSize} from './learning/editor-font-size';
import {applyTheme, readTheme, saveTheme, toggleTheme} from './theme';
import {Button} from './components/ui';
import {currentLocale, messages} from './locales/index.ts';
import {BookmarkToggle} from './learning/BookmarkToggle';
import {maxEditorSourceLength} from './learning/editor-limits';
import {maxStdinLength} from './learning/runner-input';
import {getProgressStorageErrorMessage, isQuotaExceededError} from './infrastructure/progress/storage-error';
import './App.css';

const CodeEditor = lazy(() => import('./components/CodeEditor'));

const tests = [
    {name: messages.practice.positiveNumbers, left: 19, right: 23, expected: 42},
    {name: messages.practice.zeroValues, left: 0, right: 0, expected: 0},
    {name: messages.practice.negativeNumbers, left: -8, right: 3, expected: -5},
    {name: messages.practice.minimumInteger, left: -2_147_483_648, right: 0, expected: -2_147_483_648},
    {name: messages.practice.maximumInteger, left: 2_147_483_647, right: 0, expected: 2_147_483_647},
    {
        name: messages.practice.oppositeIntegerBounds,
        left: -2_147_483_648,
        right: 2_147_483_647,
        expected: -1,
    },
];
const starterCode = `public static class Solution
{
    public static int Add(int left, int right) => left + right;
}`;
const runnerOrigin = import.meta.env.VITE_RUNNER_ORIGIN || (import.meta.env.DEV ? 'http://127.0.0.1:5174' : '');

function Practice({exercise, lessonHref}: {exercise?: PreviewExercise; lessonHref?: string}) {
    const draftExerciseId = exercise?.id ?? 'prototype-csharp-add';
    const revision = exercise?.revision ?? 1;
    const initialCode = exercise?.starterCode ?? starterCode;
    const [savedCheck, setSavedCheck] = useState<Awaited<ReturnType<typeof loadLessonCheck>>>();
    const [progressError, setProgressError] = useState<string | null>(null);
    const [source, setSource] = useState(initialCode);
    const [stdin, setStdin] = useState('');
    const [draftLoaded, setDraftLoaded] = useState(false);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'pending' | 'saving' | 'saved' | 'error' | 'quota-exceeded'>(
        'idle',
    );
    const [result, setResult] = useState<RunnerResult | null>(null);
    const [diagnosticNavigation, setDiagnosticNavigation] = useState<DiagnosticPosition | null>(null);
    const [busy, setBusy] = useState(false);
    const [solutionProgress, setSolutionProgress] = useState<{
        exerciseId: string;
        loaded: boolean;
        viewed: boolean;
    }>();
    const solutionVisible = solutionProgress?.exerciseId === exercise?.id && solutionProgress?.viewed === true;
    const solutionProgressLoaded =
        !exercise || (solutionProgress?.exerciseId === exercise.id && solutionProgress.loaded);
    const [ready, setReady] = useState(false);
    const [theme, setTheme] = useState(readTheme);
    const [editorFontSize] = useState(readEditorFontSize);
    const [startupFailed, setStartupFailed] = useState(false);
    const [isolated, setIsolated] = useState(false);
    const [panel, setPanel] = useState<'task' | 'code' | 'result'>(exercise ? 'task' : 'code');
    const frameRef = useRef<HTMLIFrameElement>(null);
    const activeRequest = useRef<{id: string; action: RunnerAction; source: string} | null>(null);
    const requestTimeout = useRef<number | undefined>(undefined);
    const progressDatabase = useProgressDatabase();
    const draftRepository = useMemo(() => new DraftRepository(progressDatabase), [progressDatabase]);
    const debouncedSave = useMemo(
        () =>
            createDebouncedSave(
                async (draft: {
                    source: string;
                    onStatus: (status: 'saving' | 'saved' | 'error' | 'quota-exceeded') => void;
                }) => {
                    draft.onStatus('saving');
                    try {
                        await draftRepository.save(draftExerciseId, revision, draft.source);
                        draft.onStatus('saved');
                    } catch (error) {
                        draft.onStatus(isQuotaExceededError(error) ? 'quota-exceeded' : 'error');
                    }
                },
            ),
        [draftRepository, draftExerciseId, revision],
    );

    useEffect(() => {
        let active = true;
        void draftRepository
            .get(draftExerciseId)
            .then(draft => {
                if (active && draft) setSource(draft.source);
            })
            .catch(error => {
                if (active) {
                    setSaveStatus('error');
                    setProgressError(getProgressStorageErrorMessage(error, messages.practice.loadDraftError));
                }
            })
            .finally(() => {
                if (active) setDraftLoaded(true);
            });
        return () => {
            active = false;
        };
    }, [draftRepository, draftExerciseId]);

    useEffect(() => {
        if (!draftLoaded) return;
        let active = true;
        const cancel = debouncedSave.schedule({
            source,
            onStatus: status => {
                if (active) setSaveStatus(status);
            },
        });
        return () => {
            active = false;
            cancel();
        };
    }, [debouncedSave, draftLoaded, source]);

    useEffect(() => {
        if (!exercise) return;
        let active = true;
        void loadLessonCheck(progressDatabase, exercise)
            .then(check => {
                if (active) {
                    setSavedCheck(check);
                    setSolutionProgress({exerciseId: exercise.id, loaded: true, viewed: check.solutionViewed});
                }
            })
            .catch(() => {
                if (active) {
                    setProgressError(messages.practice.loadCheckError);
                    setSolutionProgress({exerciseId: exercise.id, loaded: true, viewed: false});
                }
            });
        return () => {
            active = false;
        };
    }, [exercise, progressDatabase]);

    const acceptResult = useCallback(
        (message: RunnerResult) => {
            const request = activeRequest.current;
            if (!request || !isCurrentRunnerResponse(request.id, message.id)) return;
            window.clearTimeout(requestTimeout.current);
            activeRequest.current = null;
            setResult(message);
            setPanel('result');
            const status = message.status;
            if (
                !exercise ||
                request.action !== 'check' ||
                (status !== 'passed' &&
                    status !== 'failed-tests' &&
                    status !== 'compile-error' &&
                    status !== 'runtime-error' &&
                    status !== 'timeout')
            ) {
                setBusy(false);
                return;
            }
            const testResult =
                status === 'passed' || status === 'failed-tests'
                    ? {passedTests: message.tests.filter(test => test.passed).length, totalTests: message.tests.length}
                    : undefined;
            const attempt: ExerciseAttempt = {
                requestId: request.id,
                exerciseId: exercise.id,
                contentRevision: revision,
                recordedAt: Date.now(),
                status,
                testResult,
            };
            setProgressError(null);
            void saveLessonCheck(progressDatabase, exercise, attempt, request.source)
                .then(setSavedCheck)
                .catch(error =>
                    setProgressError(getProgressStorageErrorMessage(error, messages.practice.saveCheckError)),
                )
                .finally(() => setBusy(false));
        },
        [exercise, progressDatabase, revision],
    );

    useLayoutEffect(() => {
        const handleMessage = (event: MessageEvent<unknown>) => {
            if (
                event.source !== frameRef.current?.contentWindow ||
                event.origin !== runnerOrigin ||
                !isRunnerMessage(event.data)
            )
                return;
            const message = event.data;
            if (message.type === 'loading' || message.type === 'startup-failure') {
                setReady(false);
                setStartupFailed(message.type === 'startup-failure');
                return;
            }
            if (message.type === 'ready') {
                setReady(true);
                setStartupFailed(false);
                setIsolated(message.parentStorageBlocked === true);
                return;
            }
            if (message.type === 'result') acceptResult(message);
            const activeRequestId = activeRequest.current?.id;
            if (message.type === 'failure' && activeRequestId && isCurrentRunnerResponse(activeRequestId, message.id)) {
                acceptResult({
                    id: activeRequestId,
                    status: 'runtime-error',
                    stdout: '',
                    stderr: message.message,
                    diagnostics: [],
                    tests: [],
                    durationMs: 0,
                });
            }
        };
        window.addEventListener('message', handleMessage);
        return () => {
            window.removeEventListener('message', handleMessage);
            window.clearTimeout(requestTimeout.current);
        };
    }, [acceptResult]);

    const connectRunner = () => {
        setStartupFailed(false);
        frameRef.current?.contentWindow?.postMessage({channel: runnerChannel, type: 'hello'}, runnerOrigin);
    };

    const revealSolution = () => {
        if (!exercise || !solutionProgressLoaded || solutionVisible) return;
        setSolutionProgress({exerciseId: exercise.id, loaded: true, viewed: true});
        setProgressError(null);
        void markExerciseSolutionViewed(progressDatabase, exercise)
            .then(progress => {
                setSavedCheck(current => ({
                    latest: current?.latest,
                    xp: current?.xp ?? 0,
                    attempts: progress.attempts,
                    solutionViewed: progress.solutionViewed,
                }));
            })
            .catch(error =>
                setProgressError(getProgressStorageErrorMessage(error, messages.practice.saveSolutionViewError)),
            );
    };

    const start = (action: RunnerAction) => {
        if (!ready || busy || activeRequest.current) return;
        const id = crypto.randomUUID();
        activeRequest.current = {id, action, source};
        setResult(null);
        setDiagnosticNavigation(null);
        setBusy(true);
        frameRef.current?.contentWindow?.postMessage(
            {
                channel: runnerChannel,
                type: action,
                id,
                source,
                stdin,
                tests:
                    exercise?.tests.map(test => ({
                        name: test.id,
                        expectedStdout: test.expectedStdout,
                    })) ?? tests,
            },
            runnerOrigin,
        );
        requestTimeout.current = window.setTimeout(() => {
            if (activeRequest.current?.id !== id) return;
            frameRef.current?.contentWindow?.postMessage(
                {
                    channel: runnerChannel,
                    type: 'cancel',
                    id,
                },
                runnerOrigin,
            );
            acceptResult({
                id,
                status: 'timeout',
                stdout: '',
                stderr: messages.practice.timeoutError,
                diagnostics: [],
                tests: [],
                durationMs: 30_000,
            });
        }, 30_000);
    };

    const navigateToDiagnostic = (diagnostic: RunnerDiagnostic) => {
        setPanel('code');
        setDiagnosticNavigation({line: diagnostic.line, column: diagnostic.column});
    };

    const stop = () => {
        const id = activeRequest.current?.id;
        if (!id) return;
        frameRef.current?.contentWindow?.postMessage({channel: runnerChannel, type: 'cancel', id}, runnerOrigin);
        acceptResult({
            id,
            status: 'cancelled',
            stdout: '',
            stderr: messages.practice.cancelledError,
            diagnostics: [],
            tests: [],
            durationMs: 0,
        });
    };

    return (
        <div className="app-shell">
            <aside className="sidebar">
                <a className="brand" href="/">
                    <span className="brand-mark">✦</span>
                    <span>
                        RD<span className="brand-accent">Learn</span>
                    </span>
                </a>
                <div className="side-label">{messages.practice.workspace}</div>
                <nav aria-label={messages.practice.mainNavigation}>
                    {messages.practice.navItems.map((label, index) =>
                        label === messages.practice.learning ? (
                            <a key={label} className="nav-item" href="/learn">
                                <span className="nav-icon" aria-hidden="true">
                                    ▤
                                </span>
                                {messages.practice.learning}
                            </a>
                        ) : (
                            <button
                                key={label}
                                disabled={label !== messages.practice.practice}
                                title={
                                    label !== messages.practice.practice
                                        ? messages.practice.sectionInDevelopment
                                        : undefined
                                }
                                className={`nav-item ${label === messages.practice.practice ? 'active' : ''}`}
                            >
                                <span className="nav-icon">{['◫', '▤', '⌘', '⌕', '◇'][index]}</span>
                                {label}
                                {label === messages.practice.practice && <span className="nav-dot" />}
                            </button>
                        ),
                    )}
                </nav>
                <div className="sidebar-spacer" />
                <div className="runtime-card">
                    <div className="runtime-orb">◉</div>
                    <div>
                        <strong>
                            {ready
                                ? messages.practice.runnerReady
                                : startupFailed
                                  ? messages.practice.startupError
                                  : messages.practice.loadingDotnet}
                        </strong>
                        <small>
                            {isolated ? messages.practice.isolatedRuntime : messages.practice.standardRuntime}
                        </small>
                    </div>
                    <span className={`status-dot ${ready ? 'online' : ''}`} />
                </div>
                <button className="nav-item muted" disabled title={messages.practice.settingsInDevelopment}>
                    <span className="nav-icon">⚙</span>
                    {messages.practice.settings}
                </button>
                <div className="sidebar-foot">
                    {messages.practice.browserLab}
                    <br />
                    <span>{messages.practice.localExecution}</span>
                </div>
            </aside>

            <main className="main-content">
                <header className="topbar">
                    <div className="breadcrumb">
                        {messages.practice.breadcrumb} <span>/</span> <strong>{messages.practice.fundamentals}</strong>
                    </div>
                    <div className="top-actions">
                        <span className="version-pill">
                            <i /> .NET 10
                        </span>
                        <button
                            className="icon-button"
                            aria-label={
                                theme === 'dark'
                                    ? messages.practice.enableLightTheme
                                    : messages.practice.enableDarkTheme
                            }
                            title={
                                theme === 'dark'
                                    ? messages.practice.enableLightTheme
                                    : messages.practice.enableDarkTheme
                            }
                            onClick={() => {
                                const nextTheme = toggleTheme(theme);
                                setTheme(nextTheme);
                                applyTheme(nextTheme);
                                saveTheme(nextTheme);
                            }}
                        >
                            {theme === 'dark' ? '☼' : '☾'}
                        </button>
                        <div className="avatar">RD</div>
                    </div>
                </header>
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

                <div className="practice-panel-controls" role="group" aria-label={messages.practice.panels}>
                    <Button
                        type="button"
                        aria-pressed={panel === 'task'}
                        aria-controls="practice-workspace"
                        onClick={() => setPanel('task')}
                    >
                        {messages.practice.task}
                    </Button>
                    <Button
                        type="button"
                        aria-pressed={panel === 'code'}
                        aria-controls="practice-workspace"
                        onClick={() => setPanel('code')}
                    >
                        {messages.practice.code}
                    </Button>
                    <Button
                        type="button"
                        aria-pressed={panel === 'result'}
                        aria-controls="practice-output"
                        onClick={() => setPanel('result')}
                    >
                        {messages.practice.result}
                    </Button>
                </div>
                <section id="practice-workspace" className="workspace-grid" data-panel={panel}>
                    {exercise ? (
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
                                onClick={() =>
                                    solutionVisible
                                        ? setSolutionProgress(current =>
                                              current?.exerciseId === exercise.id
                                                  ? {...current, viewed: false}
                                                  : current,
                                          )
                                        : revealSolution()
                                }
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
                    ) : (
                        <div className="exercise-card panel">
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
                            <div className="test-row">
                                <span className="test-icon">✓</span>
                                <span>{messages.practice.positiveNumbers}</span>
                                <code>19 + 23 → 42</code>
                            </div>
                            <div className="test-row">
                                <span className="test-icon">✓</span>
                                <span>{messages.practice.zeroValues}</span>
                                <code>0 + 0 → 0</code>
                            </div>
                            <div className="test-row">
                                <span className="test-icon">✓</span>
                                <span>{messages.practice.negativeNumbers}</span>
                                <code>-8 + 3 → -5</code>
                            </div>
                            <div className="test-row">
                                <span className="test-icon">✓</span>
                                <span>{messages.practice.integerBounds}</span>
                                <code>Min + Max → -1</code>
                            </div>
                            <div className="hint-card">
                                <span>✦</span>
                                <div>
                                    <strong>{messages.practice.hint}</strong>
                                    <p>{messages.practice.additionHint}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="editor-panel panel">
                        <div className="editor-header">
                            <div className="editor-tabs">
                                <span className="file-icon">C#</span>
                                <strong>Solution.cs</strong>
                                <span className={`unsaved-dot ${saveStatus === 'saved' ? 'saved' : ''}`} />
                            </div>
                            <span className="editor-status">C# · .NET 10</span>
                        </div>
                        <div className="editor-wrap">
                            <Suspense
                                fallback={
                                    <div className="editor-loading" role="status">
                                        {messages.practice.loadingEditor}
                                    </div>
                                }
                            >
                                <CodeEditor
                                    value={source}
                                    theme={theme}
                                    fontSize={editorFontSize}
                                    disabled={!draftLoaded || busy}
                                    diagnosticNavigation={diagnosticNavigation}
                                    onChange={value => {
                                        setSource(value);
                                        setSaveStatus('pending');
                                    }}
                                />
                            </Suspense>
                        </div>
                        <div className="stdin-panel">
                            <div className="stdin-panel-header">
                                <label htmlFor="runner-stdin">{messages.practice.standardInput}</label>
                                <span>
                                    {stdin.length.toLocaleString(currentLocale)} /{' '}
                                    {maxStdinLength.toLocaleString(currentLocale)}
                                </span>
                            </div>
                            <textarea
                                id="runner-stdin"
                                rows={2}
                                value={stdin}
                                maxLength={maxStdinLength}
                                disabled={!draftLoaded || busy}
                                placeholder={messages.practice.stdinPlaceholder}
                                onChange={event => setStdin(event.currentTarget.value)}
                            />
                        </div>
                        <div className="editor-footer">
                            <span>
                                {saveStatus === 'pending' || saveStatus === 'saving'
                                    ? messages.practice.saving
                                    : saveStatus === 'saved'
                                      ? messages.practice.savedLocally
                                      : saveStatus === 'quota-exceeded'
                                        ? messages.storage.quotaExceeded
                                        : saveStatus === 'error'
                                          ? messages.practice.saveError
                                          : messages.practice.loadingDraft}
                            </span>
                            <span>
                                {source.length.toLocaleString(currentLocale)} /{' '}
                                {maxEditorSourceLength.toLocaleString(currentLocale)}
                            </span>
                        </div>
                        <div className="action-row">
                            <Button
                                onClick={() => {
                                    if (confirmSourceReset(source, initialCode, message => window.confirm(message))) {
                                        setSource(initialCode);
                                    }
                                }}
                                disabled={busy || !draftLoaded}
                            >
                                {messages.practice.reset}
                            </Button>
                            <div className="action-spacer" />
                            {busy ? (
                                <Button variant="stop" onClick={stop}>
                                    <span>■</span> {messages.practice.stop}
                                </Button>
                            ) : (
                                <>
                                    <Button onClick={() => start('run')} disabled={!ready || !draftLoaded}>
                                        <span>▶</span> {messages.practice.run}
                                    </Button>
                                    <Button
                                        variant="primary"
                                        onClick={() => start('check')}
                                        disabled={!ready || !draftLoaded}
                                    >
                                        <span>✓</span> {messages.practice.check}
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </section>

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
                                    <Button onClick={connectRunner}>{messages.practice.retryRunner}</Button>
                                </>
                            ) : (
                                messages.practice.runnerLoading
                            )}
                        </div>
                    )}
                    {ready && !result && !busy && (
                        <div className="output-empty">
                            <span className="prompt">›</span> {messages.practice.runOrCheckPrompt}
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
                                    onClick={() => navigateToDiagnostic(diagnostic)}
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
                <footer className="page-footer">
                    <span>{messages.practice.footer}</span>
                    <span>{messages.practice.codeNotSent}</span>
                </footer>
            </main>
            {runnerOrigin && (
                <iframe
                    ref={frameRef}
                    className="runner-frame"
                    title={messages.practice.frameTitle}
                    src={runnerOrigin}
                    onLoad={connectRunner}
                />
            )}
        </div>
    );
}

export default Practice;
