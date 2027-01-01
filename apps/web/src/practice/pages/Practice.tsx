import {isRunnerLanguage, type RunnerLanguage} from '../../../../../packages/runner-protocol/languages.ts';
import {lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {draftId, exerciseInLanguage, useCourseLanguage} from '../../learning/content/course-language.ts';
import {LanguageChoice} from '../../learning/content/LanguageChoice';
import {takePauseOffer} from '../../learning/journey/study-pause';
import {getExerciseAfter, getRequestOffer} from '../../learning/story/story-after';
import {readStoryEnabled} from '../../learning/story/story-mode';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {useTheme} from '../../appearance/use-theme';
import {
    hasSoundPreference,
    playSound,
    readSoundEnabled,
    saveSoundEnabled,
    type SoundEvent,
} from '../../appearance/sound';
import type {PreviewExercise} from '../../learning/content/preview-content';
import type {RunnerResult, RunnerDiagnostic} from '../../../../../packages/runner-protocol/protocol.ts';
import type {DiagnosticPosition} from '../editor/editor-navigation';
import {failuresToStruggle, followCheck, type CompanionEvent} from '../../learning/story/companion-talk';
import type {ExerciseAttempt} from '../../infrastructure/progress/database';
import {isStruggleFailureStatus} from '../struggle-help';
import {messages} from '../../locales/index.ts';
import {clearPlaygroundExample, readPlaygroundExample} from '../../learning/lessons/playground-example';
import {useCompanion, useCompanionLesson} from '../../components/companions/companion-context';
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
import {confirmSourceReset} from '../editor/source-reset';
import {
    isPlaygroundLanguage,
    playgroundDraftId,
    playgroundLanguages,
    playgroundStarterCode,
    readPlaygroundLanguage,
    savePlaygroundLanguage,
    type PlaygroundLanguage,
} from '../playground-language';
import {ExercisePanel, PracticeHeading} from '../components/ExercisePanel';
import {EditorPanel} from '../components/EditorPanel';
import {ResultPanel} from '../components/ResultPanel';
import {PracticeTasks} from '../components/PracticeTasks';
import {ReplayInput} from '../components/ReplayInput';
import type {TerminalGoal} from '../terminal/check';
import {checkPage} from '../web-page/check';
import {describePageProblem} from '../web-page/describe';
import type {PageGoal} from '../../../../../packages/live-page/goals.ts';
import {PageFrame} from '../web-page/PageFrame';
import {isLivePageKind} from '../../../../../packages/live-page/kinds.ts';
import {checkLivePage} from '../live-page/check-live-page';
import {findLivePageKind} from '../live-page/live-page-kind';
import {LivePreview} from '../live-page/LivePreview';
import '../../styles/App.css';

/** The pretend computer with Git and Docker is large: only the exercises about commands load it. */
const TerminalPanel = lazy(() => import('../terminal/TerminalPanel').then(module => ({default: module.TerminalPanel})));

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

interface PracticeProps {
    exercise?: PreviewExercise;
    lessonHref?: string;
}

/** An exercise of a course with several languages opens in the chosen one; every language keeps its own code. */
export default function Practice({exercise: ownExercise, lessonHref}: PracticeProps) {
    const [chosenLanguage, chooseLanguage] = useCourseLanguage();
    const [transferredExample] = useState(() => {
        if (ownExercise) return undefined;
        const id = new URLSearchParams(window.location.search).get('lessonExample');
        return id ? {id, example: readPlaygroundExample(id)} : undefined;
    });
    const [playgroundLanguage, choosePlaygroundLanguage] = useState<PlaygroundLanguage>(() =>
        isPlaygroundLanguage(transferredExample?.example?.language)
            ? transferredExample.example.language
            : readPlaygroundLanguage(),
    );
    useEffect(() => {
        if (transferredExample) clearPlaygroundExample(transferredExample.id);
    }, [transferredExample]);
    useEffect(() => {
        const transferredLanguage = transferredExample?.example?.language;
        if (!ownExercise && (!transferredLanguage || isPlaygroundLanguage(transferredLanguage)))
            savePlaygroundLanguage(playgroundLanguage);
    }, [ownExercise, playgroundLanguage, transferredExample]);
    const exercise = useMemo(
        () => ownExercise && exerciseInLanguage(ownExercise, chosenLanguage),
        [ownExercise, chosenLanguage],
    );
    if (!ownExercise) {
        const transferred = transferredExample?.example;
        if (transferred && !isPlaygroundLanguage(transferred.language))
            return (
                <PracticePage
                    exercise={undefined}
                    lessonHref={lessonHref}
                    initialCode={transferred.source}
                    initialLanguage={transferred.language}
                    draftExerciseId={'lesson-example-' + transferredExample.id}
                />
            );

        const initialCode =
            transferred?.language === playgroundLanguage
                ? transferred.source
                : playgroundStarterCode(playgroundLanguage);
        return (
            <PracticePage
                key={playgroundLanguage}
                exercise={undefined}
                lessonHref={lessonHref}
                initialCode={initialCode}
                initialLanguage={playgroundLanguage}
                draftExerciseId={
                    transferred
                        ? playgroundDraftId(playgroundLanguage, transferredExample.id, transferred.language)
                        : playgroundDraftId(playgroundLanguage)
                }
                languageChoice={
                    <LanguageChoice
                        languages={playgroundLanguages}
                        value={playgroundLanguage}
                        onChange={language => {
                            if (isPlaygroundLanguage(language)) choosePlaygroundLanguage(language);
                        }}
                    />
                }
            />
        );
    }
    if (!exercise || !ownExercise.languages) return <PracticePage exercise={exercise} lessonHref={lessonHref} />;
    return (
        <PracticePage
            key={exercise.language}
            exercise={exercise}
            draftExerciseId={draftId(exercise, ownExercise.language)}
            lessonHref={lessonHref}
            languageChoice={
                <LanguageChoice
                    languages={[ownExercise.language, ...Object.keys(ownExercise.languages)] as RunnerLanguage[]}
                    value={exercise.language}
                    onChange={chooseLanguage}
                />
            }
        />
    );
}

interface PracticePageProps extends PracticeProps {
    draftExerciseId?: string;
    languageChoice?: ReactNode;
    initialCode?: string;
    initialLanguage?: RunnerLanguage;
}

function PracticePage({
    exercise,
    lessonHref,
    draftExerciseId = exercise?.id ?? 'prototype-csharp-add',
    languageChoice,
    initialCode: transferredCode,
    initialLanguage,
}: PracticePageProps) {
    const revision = exercise?.revision ?? 1;
    const language = initialLanguage ?? (isRunnerLanguage(exercise?.language) ? exercise.language : 'csharp');
    const initialCode =
        transferredCode ??
        exercise?.starterCode ??
        playgroundStarterCode(isPlaygroundLanguage(language) ? language : 'csharp');

    const progressDatabase = useProgressDatabase();
    const tellCompanion = useCompanion();
    useCompanionLesson(exercise?.lesson.id, exercise?.courseId, exercise?.lesson.storyLines);
    const storyEnabled = readStoryEnabled();
    const [theme] = useTheme();
    const [stdin, setStdin] = useState('');
    const [replayAnswers, setReplayAnswers] = useState<string[]>([]);
    const [replayPending, setReplayPending] = useState(false);
    const [result, setResult] = useState<RunnerResult | null>(null);
    const [diagnosticNavigation, setDiagnosticNavigation] = useState<DiagnosticPosition | null>(null);
    const [soundOffer, setSoundOffer] = useState<SoundEvent | null>(null);
    const soundOfferShown = useRef(false);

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

    const failedTestName = result?.tests.find(test => !test.passed)?.name;
    const simulationGrid =
        exercise?.kind === 'VisualSimulation'
            ? (exercise.tests.find(test => test.id === failedTestName)?.grid ?? exercise.grid)
            : undefined;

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
    const shownHints = exerciseProgress.shownHints;

    useEffect(() => {
        failures.current = 0;
        setStruggling(false);
    }, [exercise?.id]);

    const requestSound = useCallback((event: SoundEvent) => {
        if (playSound(event)) return;
        if (readSoundEnabled() || hasSoundPreference() || soundOfferShown.current) return;
        soundOfferShown.current = true;
        setSoundOffer(event);
    }, []);

    const openHint = useCallback(() => {
        if (exerciseProgress.revealHint()) requestSound('hint');
        setPanel('task');
        // The task panel may be folded away on a phone until the next frame.
        requestAnimationFrame(() => document.getElementById('task-help-title')?.focus());
    }, [exerciseProgress.revealHint, requestSound, setPanel]);

    const handleRunnerResult = useCallback(
        (message: RunnerResult & {environmentFailure?: true}) => {
            if (message.environmentFailure) {
                setResult(message);
                setPanel('result');
                return;
            }
            // A successful result can lead straight to the next exercise. Publish it
            // after the progress transaction so navigation cannot interrupt the save.
            if (message.status !== 'passed' || !exercise) setResult(message);
            setPanel('result');
            const status = message.status;
            let event = companionEvents[status];
            if (exercise && event && (status === 'passed' || isStruggleFailureStatus(message))) {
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
                const award = check?.awarded;
                requestSound(award?.module ? 'module' : award?.lesson ? 'lesson' : 'success');
                if (!check) return;
                if (takePauseOffer(check.awarded.module > 0)) setPauseId(message.id);
            });
        },
        [exercise, revision, exerciseProgress, draft.source, requestSound, setPanel, tellCompanion],
    );

    const runner = useLazyRunner({
        language,
        onResult: handleRunnerResult,
        getSource: () => draft.source,
        getStdin: () => stdin,
        getTests: () =>
            exercise?.tests.map(({id, expectedStdout = '', replace, setup, query, anyOrder, requests}) => ({
                name: id,
                expectedStdout,
                replace,
                setup,
                query,
                anyOrder,
                requests,
            })) ?? [],
        database: exercise?.database,
    });
    const terminal = exercise?.kind === 'Terminal' ? exercise.terminal : undefined;
    // The pretend terminal only reads text, so it needs no runner.
    const checkGoals = () => {
        if (!terminal || !exercise) return;
        const goals = exercise.tests as unknown as TerminalGoal[];
        void import('../terminal/check').then(({checkTerminal}) =>
            handleRunnerResult(checkTerminal(crypto.randomUUID(), terminal, goals, draft.source)),
        );
    };
    const webPage = exercise?.kind === 'WebPage';
    const pageLanguage = webPage && isLivePageKind(exercise.language) ? exercise.language : undefined;
    const [checkingPage, setCheckingPage] = useState(false);
    // The site draws the page itself: without scripts it needs no runner either.
    const checkWebPage = () => {
        if (!exercise) return;
        setCheckingPage(true);
        const goals = exercise.tests as unknown as PageGoal[];
        const id = crypto.randomUUID();
        const live = findLivePageKind(pageLanguage, initialCode + draft.source);
        const check = live
            ? checkLivePage(id, live, goals, draft.source, describePageProblem)
            : checkPage(id, goals, draft.source, describePageProblem);
        void check.then(handleRunnerResult).finally(() => setCheckingPage(false));
    };
    /** Goals are checked on the site itself, so there is no runner to load and to wait for. */
    const goalTexts = terminal ? messages.practice.terminal : webPage ? messages.practice.webPage : undefined;
    const replayMode = exercise?.inputMode === 'replay';

    const submitReplayAnswer = useCallback(
        (answer: string) => {
            if (!replayMode || runner.busy || replayPending || runner.startupFailed) return;
            const nextAnswers = [...replayAnswers, answer];
            setReplayAnswers(nextAnswers);
            setStdin(nextAnswers.join('\n'));
            setResult(null);
            setReplayPending(true);
            runner.load();
        },
        [replayMode, runner.busy, runner.load, runner.startupFailed, replayPending, replayAnswers],
    );

    const resetReplay = useCallback(() => {
        setReplayAnswers([]);
        setStdin('');
        setResult(null);
        setReplayPending(false);
        setPanel('task');
    }, [setPanel]);

    useEffect(() => {
        if (!replayPending) return;
        if (runner.startupFailed) {
            setReplayPending(false);
            return;
        }
        if (!draft.draftLoaded || !runner.ready || runner.busy) return;
        runner.start('run');
        setReplayPending(false);
    }, [draft.draftLoaded, replayPending, runner.busy, runner.ready, runner.start, runner.startupFailed]);

    // Python is small enough to load as soon as its exercise opens, so the first run does not wait for it.
    const loadRunner = runner.load;
    useEffect(() => {
        if (language !== 'csharp' && language !== 'aspnet') loadRunner();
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

    const handleRestartFromBlank = useCallback(() => {
        if (!confirmSourceReset(draft.source, initialCode, message => window.confirm(message))) return;
        draft.setSource('');
        setPanel('code');
    }, [draft, initialCode, setPanel]);

    return (
        <>
            <Page
                className="practice-page"
                scene={sceneOfModule(exercise?.module.id)}
                crumbs={
                    exercise
                        ? [{label: exercise.module.title, href: '/learn/' + exercise.courseId}, {label: exercise.title}]
                        : [{label: messages.shell.playground}]
                }
                status={
                    goalTexts ? (
                        <span className="runtime-status online">{goalTexts.ready}</span>
                    ) : (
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
                    )
                }
            >
                <PracticeHeading exercise={exercise} lessonHref={lessonHref} language={language} />
                {languageChoice}
                {!exercise && draft.progressError && <p role="alert">{draft.progressError}</p>}

                {soundOffer && (
                    <div className="practice-sound-offer" role="status">
                        <span>{messages.practice.soundOffer}</span>
                        <Button
                            type="button"
                            onClick={() => {
                                saveSoundEnabled(true);
                                setSoundOffer(null);
                                playSound(soundOffer);
                            }}
                        >
                            {messages.practice.enableSound}
                        </Button>
                        <Button
                            type="button"
                            onClick={() => {
                                saveSoundEnabled(false);
                                setSoundOffer(null);
                            }}
                        >
                            {messages.practice.dismissSoundOffer}
                        </Button>
                    </div>
                )}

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
                        {terminal ? messages.practice.terminal.title : messages.practice.code}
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
                            hintProgressLoaded={exerciseProgress.hintProgressLoaded}
                            progressError={exerciseProgress.progressError || draft.progressError}
                            shownHints={shownHints}
                            onShowHint={openHint}
                        />
                    )}
                    {terminal ? (
                        <Suspense fallback={<div className="editor-loading">{messages.practice.loadingEditor}</div>}>
                            <TerminalPanel
                                key={draftExerciseId}
                                setup={terminal}
                                source={draft.source}
                                saveStatus={draft.saveStatus}
                                disabled={!draft.draftLoaded}
                                onSourceChange={handleSourceChange}
                                onCheck={checkGoals}
                                menu={exercise && <BookmarkToggle targetType="exercise" targetId={exercise.id} />}
                            />
                        </Suspense>
                    ) : (
                        <EditorPanel
                            source={draft.source}
                            language={pageLanguage ?? language}
                            stdin={stdin}
                            theme={theme}
                            saveStatus={draft.saveStatus}
                            snippets={snippets}
                            draftLoaded={draft.draftLoaded}
                            busy={runner.busy || checkingPage}
                            runnerAvailable={webPage || (Boolean(runner.runnerOrigin) && !runner.startupFailed)}
                            onEngage={webPage ? () => {} : runner.load}
                            diagnosticNavigation={diagnosticNavigation}
                            onSourceChange={handleSourceChange}
                            onStdinChange={setStdin}
                            onRun={() => runner.start('run')}
                            onCheck={webPage ? checkWebPage : exercise ? () => runner.start('check') : undefined}
                            checkDisabled={replayMode && replayAnswers.length > 0}
                            onStop={runner.stop}
                            onReset={handleReset}
                            initialCode={initialCode}
                            preview={
                                webPage && (
                                    <div className="page-result">
                                        <p>{messages.practice.webPage.page}</p>
                                        {pageLanguage && findLivePageKind(pageLanguage, initialCode + draft.source) ? (
                                            draft.draftLoaded && (
                                                <LivePreview
                                                    key={draftExerciseId}
                                                    source={draft.source}
                                                    initialSource={initialCode}
                                                    kind={pageLanguage}
                                                />
                                            )
                                        ) : (
                                            <PageFrame source={draft.source} title={messages.practice.webPage.page} />
                                        )}
                                    </div>
                                )
                            }
                            menu={exercise && <BookmarkToggle targetType="exercise" targetId={exercise.id} />}
                        />
                    )}
                </section>

                <ResultPanel
                    key={exercise?.id ?? 'playground'}
                    language={language}
                    goals={goalTexts}
                    result={result}
                    simulationGrid={simulationGrid}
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
                    module={exercise?.module}
                    database={progressDatabase}
                    storyEnabled={storyEnabled}
                    storyAfter={exercise && getExerciseAfter(exercise, awarded, storyEnabled)}
                    requestOffer={exercise && getRequestOffer(exercise, awarded, storyEnabled)}
                    explanation={exercise?.explanation}
                    purpose={exercise?.purpose}
                    canOfferHelp={
                        struggling && !goalTexts && exercise !== undefined && exerciseProgress.hintProgressLoaded
                    }
                    onRestartFromBlank={exercise ? handleRestartFromBlank : undefined}
                    onOpenHint={
                        struggling &&
                        exercise &&
                        exerciseProgress.hintProgressLoaded &&
                        shownHints < exercise.hints.length
                            ? openHint
                            : undefined
                    }
                    offerPause={pauseId !== undefined && pauseId === result?.id}
                />

                {replayMode && (
                    <ReplayInput
                        answers={replayAnswers}
                        busy={runner.busy}
                        disabled={!draft.draftLoaded || runner.startupFailed}
                        pending={replayPending}
                        finished={
                            result?.status === 'success' &&
                            result.stdout.includes(messages.practice.replayInputSuccessMarker)
                        }
                        onAnswer={submitReplayAnswer}
                        onReset={resetReplay}
                    />
                )}

                {exercise && (
                    <nav className="practice-navigation" aria-label={messages.practice.navigation}>
                        {lessonHref && (
                            <a className="button-secondary" href={lessonHref}>
                                {messages.practice.backToLesson}
                            </a>
                        )}
                        {/* The order of the course: it stays open even when nothing is solved on this visit. */}
                        {exercise.next && result?.status !== 'passed' && (
                            <a className="button-secondary practice-navigation-next" href={exercise.next.href}>
                                {messages.practice.onward(exercise.next.title)}
                            </a>
                        )}
                    </nav>
                )}

                {!exercise && <PracticeTasks />}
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
