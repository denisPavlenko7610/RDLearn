import {useCallback, useEffect, useRef, useState} from 'react';
import {takePauseOffer} from '../../learning/journey/study-pause';
import {getStoryAfter} from '../../learning/story/story-after';
import {readStoryEnabled} from '../../learning/story/story-mode';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {useTheme} from '../../appearance/use-theme';
import type {PreviewExercise} from '../../learning/content/preview-content';
import type {RunnerResult, RunnerDiagnostic} from '../../../../../packages/runner-protocol/protocol.ts';
import type {DiagnosticPosition} from '../editor/editor-navigation';
import {failuresToStruggle, followCheck, type CompanionEvent} from '../../learning/story/companion-talk';
import type {ExerciseAttempt} from '../../infrastructure/progress/database';
import {messages} from '../../locales/index.ts';
import {useCompanion} from '../../components/companions/companion-context';
import {Page} from '../../components/Page';
import {Button} from '../../components/ui';
import {useLazyRunner} from '../hooks/useLazyRunner';
import {useDraft} from '../hooks/useDraft';
import {useExerciseProgress} from '../hooks/useExerciseProgress';
import {BookmarkToggle} from '../../learning/bookmarks/BookmarkToggle';
import {sceneOfModule} from '../../learning/story/scene';
import {useNextStep} from '../../learning/journey/useNextStep';
import {useOpenSnippets} from '../editor/useOpenSnippets';
import {usePanel} from '../hooks/usePanel';
import {ExercisePanel, PracticeHeading} from '../components/ExercisePanel';
import {EditorPanel} from '../components/EditorPanel';
import {ResultPanel} from '../components/ResultPanel';
import '../../styles/App.css';

const playgroundStarterCode = `string name = "RDLearn";
Console.WriteLine($"Hello, {name}!");`;

// The former demo starter has no entry point; replace it when it was autosaved unchanged.
const formerPlaygroundStarterCode = `public static class Solution
{
    public static int Add(int left, int right) => left + right;
}`;

/** A stopped run and a changed input line are not worth a comment. */
const companionEvents: Partial<Record<RunnerResult['status'], CompanionEvent>> = {
    success: 'ran',
    passed: 'passed',
    'failed-tests': 'failed',
    'compile-error': 'broken',
    'runtime-error': 'crashed',
    timeout: 'stuck',
};

function Practice({exercise, lessonHref}: {exercise?: PreviewExercise; lessonHref?: string}) {
    const draftExerciseId = exercise?.id ?? 'prototype-csharp-add';
    const revision = exercise?.revision ?? 1;
    const language = exercise?.language === 'python' ? 'python' : 'csharp';
    const initialCode = exercise?.starterCode ?? playgroundStarterCode;

    const progressDatabase = useProgressDatabase();
    const tellCompanion = useCompanion();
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

    const savedRequestId = exerciseProgress.savedCheck?.latest?.requestId;
    const resultSaved = result?.status === 'passed' && savedRequestId === result.id;
    const nextStep = useNextStep(exercise?.courseId, resultSaved ? result.id : undefined);
    const snippets = useOpenSnippets(exercise?.courseId, resultSaved ? result.id : undefined);
    // Without saved progress the order of the course is the best answer left.
    const next =
        nextStep.status === 'ready'
            ? (nextStep.step ?? undefined)
            : nextStep.status === 'error' || exerciseProgress.progressError
              ? exercise?.next
              : undefined;

    const awarded = savedRequestId === result?.id ? exerciseProgress.savedCheck?.awarded : undefined;
    /** The passed check under which a break is offered. */
    const [pauseId, setPauseId] = useState<string>();

    /** Failed checks in a row on this visit; the companion follows them. */
    const failures = useRef(0);
    const [struggling, setStruggling] = useState(false);
    const [shownHints, setShownHints] = useState(0);

    const openHint = useCallback(() => {
        setShownHints(count => count + 1);
        setPanel('task');
        // The task panel may be folded away on a phone until the next frame.
        requestAnimationFrame(() => document.getElementById('task-help-title')?.focus());
    }, [setPanel]);

    const handleRunnerResult = useCallback(
        (message: RunnerResult) => {
            // A successful result can lead straight to the next exercise. Publish it
            // after the progress transaction so navigation cannot interrupt the save.
            if (message.status !== 'passed' || !exercise) setResult(message);
            setPanel('result');
            const status = message.status;
            let event = companionEvents[status];
            if (exercise && event) {
                const followed = followCheck(failures.current, event);
                failures.current = followed.failures;
                event = followed.event;
                setStruggling(followed.failures >= failuresToStruggle);
            }
            if (event) tellCompanion({type: 'react', event});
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
            void exerciseProgress.recordAttempt(attempt, draft.source).then(check => {
                if (status !== 'passed') return;
                setResult(message);
                if (!check) return;
                if (takePauseOffer(check.awarded.module > 0)) setPauseId(message.id);
            });
        },
        [exercise, revision, exerciseProgress, draft.source, setPanel, tellCompanion],
    );

    const runner = useLazyRunner({
        language,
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

    // Python is small enough to load as soon as its exercise opens, so the first run does not wait for it.
    const loadRunner = runner.load;
    useEffect(() => {
        if (language === 'python') loadRunner();
    }, [language, loadRunner]);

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
                scene={sceneOfModule(exercise?.module.id)}
                crumbs={
                    exercise
                        ? [{label: messages.shell.practice, href: '/practice'}, {label: exercise.title}]
                        : [{label: messages.shell.playground}]
                }
                status={
                    <span
                        className={'runtime-status' + (runner.ready ? ' online' : '')}
                        title={
                            runner.isolated
                                ? messages.practice.isolatedRuntime(language)
                                : messages.practice.standardRuntime(language)
                        }
                    >
                        {!runner.requested
                            ? messages.practice.runnerIdle(language)
                            : runner.ready
                              ? messages.practice.runnerReady(language)
                              : runner.startupFailed
                                ? messages.practice.startupError
                                : messages.practice.loadingRuntime(language)}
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
                            shownHints={shownHints}
                            onShowHint={() => setShownHints(count => count + 1)}
                        />
                    )}
                    <EditorPanel
                        source={draft.source}
                        language={exercise?.language}
                        stdin={stdin}
                        theme={theme}
                        saveStatus={draft.saveStatus}
                        snippets={snippets}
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
                        menu={exercise && <BookmarkToggle targetType="exercise" targetId={exercise.id} />}
                    />
                </section>

                <ResultPanel
                    language={language}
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
                    next={next}
                    awarded={awarded}
                    storyAfter={getStoryAfter(exercise?.lesson.after, awarded, readStoryEnabled())}
                    solution={exercise?.solution}
                    onOpenHint={struggling && exercise && shownHints < exercise.hints.length ? openHint : undefined}
                    offerPause={pauseId !== undefined && pauseId === result?.id}
                />

                {exercise && (
                    <nav className="practice-navigation" aria-label={messages.practice.navigation}>
                        {lessonHref && <a href={lessonHref}>{messages.practice.backToLesson}</a>}
                        {/* The order of the course: it stays open even when nothing is solved on this visit. */}
                        {exercise.next && result?.status !== 'passed' && (
                            <a className="button-secondary practice-navigation-next" href={exercise.next.href}>
                                {messages.practice.onward(exercise.next.title)}
                            </a>
                        )}
                    </nav>
                )}

                <footer className="page-footer">
                    <span>{messages.practice.footer}</span>
                    <span>{messages.practice.codeNotSent}</span>
                </footer>
            </Page>

            {runner.requested && runner.runnerOrigin && (
                <iframe
                    ref={runner.attachFrame}
                    className="runner-frame"
                    title={messages.practice.frameTitle(language)}
                    src={runner.runnerOrigin}
                    onLoad={runner.connectRunner}
                />
            )}
        </>
    );
}

export default Practice;
