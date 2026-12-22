import {useCallback, useState} from 'react';
import {useProgressDatabase} from './progress-provider';
import {readTheme} from './theme';
import type {PreviewExercise} from './learning/preview-content';
import type {RunnerResult, RunnerDiagnostic} from './learning/language-runner';
import type {DiagnosticPosition} from './learning/editor-navigation';
import type {ExerciseAttempt} from './infrastructure/progress/database';
import {messages} from './locales/index.ts';
import {Button} from './components/ui';
import {useRunner} from './practice/hooks/useRunner';
import {useDraft} from './practice/hooks/useDraft';
import {useExerciseProgress} from './practice/hooks/useExerciseProgress';
import {usePanel} from './practice/hooks/usePanel';
import {PracticeSidebar} from './practice/components/PracticeSidebar';
import {PracticeTopbar} from './practice/components/PracticeTopbar';
import {ExercisePanel} from './practice/components/ExercisePanel';
import {EditorPanel} from './practice/components/EditorPanel';
import {ResultPanel} from './practice/components/ResultPanel';
import './App.css';

const starterCode = `public static class Solution
{
    public static int Add(int left, int right) => left + right;
}`;

const defaultTests = [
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

function Practice({exercise, lessonHref}: {exercise?: PreviewExercise; lessonHref?: string}) {
    const draftExerciseId = exercise?.id ?? 'prototype-csharp-add';
    const revision = exercise?.revision ?? 1;
    const initialCode = exercise?.starterCode ?? starterCode;

    const progressDatabase = useProgressDatabase();
    const [theme] = useState(readTheme);
    const [stdin, setStdin] = useState('');
    const [result, setResult] = useState<RunnerResult | null>(null);
    const [diagnosticNavigation, setDiagnosticNavigation] = useState<DiagnosticPosition | null>(null);

    const {panel, setPanel} = usePanel({initialPanel: exercise ? 'task' : 'code'});

    const draft = useDraft({
        database: progressDatabase,
        exerciseId: draftExerciseId,
        revision,
        initialCode,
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
                          totalTests: message.tests.length,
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

    const runner = useRunner({
        onResult: handleRunnerResult,
        getSource: () => draft.source,
        getStdin: () => stdin,
        getTests: () =>
            exercise?.tests.map(test => ({
                name: test.id,
                expectedStdout: test.expectedStdout,
            })) ??
            defaultTests.map(t => ({name: t.name, expectedStdout: String(t.expected)})),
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
        <div className="app-shell">
            <PracticeSidebar
                ready={runner.ready}
                startupFailed={runner.startupFailed}
                isolated={runner.isolated}
            />

            <main className="main-content">
                <PracticeTopbar />

                <ExercisePanel
                    exercise={exercise}
                    lessonHref={lessonHref}
                    savedCheck={exerciseProgress.savedCheck}
                    solutionVisible={exerciseProgress.solutionVisible}
                    solutionProgressLoaded={exerciseProgress.solutionProgressLoaded}
                    progressError={exerciseProgress.progressError || draft.progressError}
                    onRevealSolution={exerciseProgress.revealSolution}
                    onHideSolution={exerciseProgress.hideSolution}
                />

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
                    <EditorPanel
                        source={draft.source}
                        stdin={stdin}
                        theme={theme}
                        saveStatus={draft.saveStatus}
                        draftLoaded={draft.draftLoaded}
                        busy={runner.busy}
                        ready={runner.ready}
                        diagnosticNavigation={diagnosticNavigation}
                        onSourceChange={handleSourceChange}
                        onStdinChange={setStdin}
                        onRun={() => runner.start('run')}
                        onCheck={() => runner.start('check')}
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
                    runnerOrigin={runner.runnerOrigin}
                    onNavigateToDiagnostic={handleNavigateToDiagnostic}
                    onConnectRunner={runner.connectRunner}
                    panel={panel}
                />

                <footer className="page-footer">
                    <span>{messages.practice.footer}</span>
                    <span>{messages.practice.codeNotSent}</span>
                </footer>
            </main>

            {runner.runnerOrigin && (
                <iframe
                    ref={runner.frameRef}
                    className="runner-frame"
                    title={messages.practice.frameTitle}
                    src={runner.runnerOrigin}
                    onLoad={runner.connectRunner}
                />
            )}
        </div>
    );
}

export default Practice;
