import {useCallback, useState} from 'react';
import {useProgressDatabase} from './progress-provider';
import {useTheme} from './use-theme';
import type {PreviewExercise} from './learning/preview-content';
import type {RunnerResult, RunnerDiagnostic} from './learning/language-runner';
import type {DiagnosticPosition} from './learning/editor-navigation';
import type {ExerciseAttempt} from './infrastructure/progress/database';
import {messages} from './locales/index.ts';
import {Page} from './components/Page';
import {Button} from './components/ui';
import {useLazyRunner} from './practice/hooks/useLazyRunner';
import {useDraft} from './practice/hooks/useDraft';
import {useExerciseProgress} from './practice/hooks/useExerciseProgress';
import {usePanel} from './practice/hooks/usePanel';
import {ExercisePanel, PracticeHeading} from './practice/components/ExercisePanel';
import {EditorPanel} from './practice/components/EditorPanel';
import {ResultPanel} from './practice/components/ResultPanel';
import './App.css';

const playgroundStarterCode = `string name = "RDLearn";
Console.WriteLine($"Hello, {name}!");`;

// The former demo starter has no entry point; replace it when it was autosaved unchanged.
const formerPlaygroundStarterCode = `public static class Solution
{
    public static int Add(int left, int right) => left + right;
}`;

function Practice({exercise, lessonHref}: {exercise?: PreviewExercise; lessonHref?: string}) {
    const draftExerciseId = exercise?.id ?? 'prototype-csharp-add';
    const revision = exercise?.revision ?? 1;
    const initialCode = exercise?.starterCode ?? playgroundStarterCode;

    const progressDatabase = useProgressDatabase();
    const [theme] = useTheme();
    const [stdin, setStdin] = useState('');
    const [result, setResult] = useState<RunnerResult | null>(null);
    const [diagnosticNavigation, setDiagnosticNavigation] = useState<DiagnosticPosition | null>(null);

    const {panel, setPanel} = usePanel({initialPanel: exercise ? 'task' : 'code'});

    const draft = useDraft({
        database: progressDatabase,
        exerciseId: draftExerciseId,
        revision,
        initialCode,
        obsoleteCode: exercise ? undefined : formerPlaygroundStarterCode,
    });

    const exerciseProgress = useExerciseProgress({
        database: progressDatabase,
        exercise,
    });

    const handleRunnerResult = useCallback(
        (message: RunnerResult) => {
            setResult(message);
            setPanel('result');
            const status = message.status;
            if (
                !exercise ||
                (status !== 'passed' &&
                    status !== 'failed-tests' &&
                    status !== 'compile-error' &&
                    status !== 'runtime-error' &&
                    status !== 'timeout')
            ) {
                return;
            }
            const testResult =
                status === 'passed' || status === 'failed-tests'
                    ? {
                          passedTests: message.tests.filter((t: {passed: boolean}) => t.passed).length,
                          // The check stops at the first failure, so the result may not list every test.
                          totalTests: exercise.tests.length,
                      }
                    : undefined;
            const attempt: ExerciseAttempt = {
                requestId: message.id,
                exerciseId: exercise.id,
                contentRevision: revision,
                recordedAt: Date.now(),
                status,
                testResult,
            };
            void exerciseProgress.recordAttempt(attempt, draft.source);
        },
        [exercise, revision, exerciseProgress, draft.source, setPanel],
    );

    const runner = useLazyRunner({
        onResult: handleRunnerResult,
        getSource: () => draft.source,
        getStdin: () => stdin,
        getTests: () =>
            exercise?.tests.map(test => ({
                name: test.id,
                expectedStdout: test.expectedStdout,
                replace: test.replace,
            })) ?? [],
    });

    const handleNavigateToDiagnostic = useCallback(
        (diagnostic: RunnerDiagnostic) => {
            setPanel('code');
            setDiagnosticNavigation({line: diagnostic.line, column: diagnostic.column});
        },
        [setPanel],
    );

    const handleSourceChange = useCallback(
        (source: string) => {
            draft.setSource(source);
        },
        [draft],
    );

    const handleReset = useCallback(() => {
        draft.resetToInitial();
    }, [draft]);

    return (
        <>
            <Page
                className="practice-page"
                crumbs={
                    exercise
                        ? [{label: messages.shell.practice, href: '/practice'}, {label: exercise.title}]
                        : [{label: messages.shell.playground}]
                }
                status={
                    <span
                        className={'runtime-status' + (runner.ready ? ' online' : '')}
                        title={runner.isolated ? messages.practice.isolatedRuntime : messages.practice.standardRuntime}
                    >
                        {!runner.requested
                            ? messages.practice.runnerIdle
                            : runner.ready
                              ? messages.practice.runnerReady
                              : runner.startupFailed
                                ? messages.practice.startupError
                                : messages.practice.loadingDotnet}
                    </span>
                }
            >
                <PracticeHeading exercise={exercise} lessonHref={lessonHref} />
                {!exercise && draft.progressError && <p role="alert">{draft.progressError}</p>}

                <div className="practice-panel-controls" role="group" aria-label={messages.practice.panels}>
                    {exercise && (
                        <Button
                            type="button"
                            aria-pressed={panel === 'task'}
                            aria-controls="practice-workspace"
                            onClick={() => setPanel('task')}
                        >
                            {messages.practice.task}
                        </Button>
                    )}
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

                <section
                    id="practice-workspace"
                    className={exercise ? 'workspace-grid' : 'workspace-grid workspace-grid-single'}
                    data-panel={panel}
                >
                    {exercise && (
                        <ExercisePanel
                            exercise={exercise}
                            savedCheck={exerciseProgress.savedCheck}
                            solutionVisible={exerciseProgress.solutionVisible}
                            solutionProgressLoaded={exerciseProgress.solutionProgressLoaded}
                            progressError={exerciseProgress.progressError || draft.progressError}
                            onRevealSolution={exerciseProgress.revealSolution}
                            onHideSolution={exerciseProgress.hideSolution}
                        />
                    )}
                    <EditorPanel
                        source={draft.source}
                        stdin={stdin}
                        theme={theme}
                        saveStatus={draft.saveStatus}
                        draftLoaded={draft.draftLoaded}
                        busy={runner.busy}
                        runnerAvailable={Boolean(runner.runnerOrigin) && !runner.startupFailed}
                        onEngage={runner.load}
                        diagnosticNavigation={diagnosticNavigation}
                        onSourceChange={handleSourceChange}
                        onStdinChange={setStdin}
                        onRun={() => runner.start('run')}
                        onCheck={exercise ? () => runner.start('check') : undefined}
                        onStop={runner.stop}
                        onReset={handleReset}
                        initialCode={initialCode}
                    />
                </section>

                <ResultPanel
                    result={result}
                    busy={runner.busy}
                    ready={runner.ready}
                    startupFailed={runner.startupFailed}
                    requested={runner.requested}
                    canCheck={exercise !== undefined}
                    testCount={exercise?.tests.length}
                    onNavigateToDiagnostic={handleNavigateToDiagnostic}
                    onConnectRunner={runner.connectRunner}
                    panel={panel}
                    next={exercise?.next}
                    awarded={
                        exerciseProgress.savedCheck?.latest?.requestId === result?.id
                            ? exerciseProgress.savedCheck?.awarded
                            : undefined
                    }
                />

                <footer className="page-footer">
                    <span>{messages.practice.footer}</span>
                    <span>{messages.practice.codeNotSent}</span>
                </footer>
            </Page>

            {runner.requested && runner.runnerOrigin && (
                <iframe
                    ref={runner.attachFrame}
                    className="runner-frame"
                    title={messages.practice.frameTitle}
                    src={runner.runnerOrigin}
                    onLoad={runner.connectRunner}
                />
            )}
        </>
    );
}

export default Practice;
