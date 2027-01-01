import {Fragment, useEffect, useRef, useState} from 'react';
import {ProgramError} from '../../components/ProgramError';
import {Button} from '../../components/ui';
import {PauseOffer} from './PauseOffer';
import {StoryAfter} from './StoryAfter';
import {SimulationReplay} from '../simulation/SimulationReplay';
import {SafeMarkdown} from '../../learning/content/SafeMarkdown';
import {messages} from '../../locales/index.ts';
import type {NextStep} from '../../learning/journey/next-step';
import type {PreviewExercise, PreviewModule, StoryLine} from '../../learning/content/preview-content';
import type {RunnerLanguage, RunnerResult, RunnerDiagnostic} from '../../../../../packages/runner-protocol/protocol.ts';
import type {CheckAward} from '../../learning/lessons/lesson-progress';
import {alignOutput} from '../database/align-output';
import {displayOutputLines, findOutputDifference, type OutputDifferenceHint} from '../output-difference';
import {explainCompileError} from '../runtime/compile-error';
import {getModuleCompletion} from '../module-completion';
import {ModuleCompletionCard} from './ModuleCompletionCard';
import {ModuleCompletionScene} from './ModuleCompletionScene';
import {ProgramPictures} from './ProgramPictures';
import {SamBreak} from './SamBreak';
import {SupportOffer} from './SupportOffer';
import type {ProgressDatabase} from '../../infrastructure/progress/database';
import {nextStruggleHelpStep, type StruggleHelpStep} from '../struggle-help';

function renderComparedOutput(
    value: string,
    differenceLine: number | undefined,
    emptyLabel?: string,
    showWhitespace = false,
) {
    return displayOutputLines(value, differenceLine, emptyLabel, showWhitespace).map(({text, different}, index) => (
        <Fragment key={index}>
            {index > 0 && '\n'}
            {different ? <mark className="output-difference-line">{text}</mark> : text}
        </Fragment>
    ));
}

function getDifferenceHint(hint: OutputDifferenceHint) {
    switch (hint) {
        case 'case':
            return messages.practice.outputCaseHint;
        case 'extra-space':
            return messages.practice.outputExtraSpaceHint;
        case 'missing-space':
            return messages.practice.outputMissingSpaceHint;
        case 'spacing':
            return messages.practice.outputSpacingHint;
    }
}

type GoalTexts = Record<'intro' | 'check' | 'passed' | 'failed' | 'done' | 'left', string>;

export interface ResultPanelProps {
    language?: RunnerLanguage;
    /** The result lists the goals of a pretend terminal or a web page instead of program output. */
    goals?: GoalTexts;
    result: RunnerResult | null;
    simulationGrid?: readonly string[];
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
    module?: PreviewModule;
    database: ProgressDatabase;
    storyEnabled: boolean;
    /** The story line of the lesson that this very check has completed. */
    storyAfter?: StoryLine;
    /** An optional program for a character, offered when the lesson is completed. */
    requestOffer?: NonNullable<PreviewExercise['lesson']['requests']>[number];
    /** Set for the one passed check after which a break is offered. */
    offerPause?: boolean;
    /** Why the exercise works this way, shown only after the learner's own solution has passed. */
    explanation?: string;
    /** Set after several failed checks while the exercise still has a closed hint. */
    onOpenHint?: () => void;
    purpose?: string;
    canOfferHelp?: boolean;
    onRestartFromBlank?: () => void;
}

export function ResultPanel({
    language = 'csharp',
    goals,
    result,
    simulationGrid,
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
    module,
    database,
    storyEnabled,
    storyAfter,
    requestOffer,
    offerPause = false,
    explanation,
    onOpenHint,
    purpose,
    canOfferHelp = false,
    onRestartFromBlank,
}: ResultPanelProps) {
    const section = useRef<HTMLElement>(null);
    const [helpStep, setHelpStep] = useState<StruggleHelpStep | null>(null);
    const [showWhitespaceFor, setShowWhitespaceFor] = useState<string | null>(null);
    const showWhitespace = result !== null && showWhitespaceFor === result.id;

    // The pressed button is replaced while the code runs, so the focus would be lost and Tab would start from the top.
    useEffect(() => {
        const output = section.current;
        if (!result || !output) return;
        if (!document.activeElement || document.activeElement === document.body) output.focus({preventScroll: true});
        output.scrollIntoView({block: 'nearest'});
    }, [result]);

    const failedTest = result?.tests.find(test => !test.passed);
    const failedInput = failedTest?.input;
    const firstDiagnostic = result?.diagnostics[0];
    const outputDifference =
        failedTest && !failedTest.error && failedTest.actual !== null
            ? findOutputDifference(String(failedTest.expected), String(failedTest.actual))
            : null;
    const moduleCompletion = getModuleCompletion(module, result?.status, awarded);
    const commands =
        result?.status === 'success' || result?.status === 'passed'
            ? result.stdout
            : result?.status === 'failed-tests' && !failedTest?.error && typeof failedTest?.actual === 'string'
              ? failedTest.actual
              : undefined;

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
                    <p>{goals ? goals.intro : messages.practice.beforeFirstRun.intro}</p>
                    {goals ? (
                        <p>{goals.check}</p>
                    ) : (
                        <ul>
                            {canCheck && <li>{messages.practice.beforeFirstRun.check}</li>}
                            {!canCheck && <li>{messages.practice.beforeFirstRun.run}</li>}
                            <li>{messages.practice.beforeFirstRun.errors(language)}</li>
                        </ul>
                    )}
                </div>
            )}
            {busy && ready && (
                <div className="output-empty">
                    <span className="spinner" />{' '}
                    {language === 'csharp' || language === 'aspnet'
                        ? messages.practice.compiling
                        : messages.practice.running}
                </div>
            )}
            {result && (
                <div className="result-body">
                    {simulationGrid && commands !== undefined && (
                        <SimulationReplay resultId={result.id} grid={simulationGrid} stdout={commands} />
                    )}
                    {result.status === 'passed' && (
                        <div className="task-passed">
                            <strong>
                                {goals ? goals.passed : messages.practice.taskPassed}
                            </strong>
                            {awarded && awarded.exercise + awarded.lesson + awarded.module > 0 && (
                                <span>
                                    {messages.practice.awarded(awarded.exercise, awarded.lesson, awarded.module)}
                                </span>
                            )}
                        </div>
                    )}
                    {moduleCompletion && (
                        <section className="module-completion">
                            <h3>{messages.practice.moduleCompletion.title(module?.title ?? '')}</h3>
                            <p>{moduleCompletion.story}</p>
                            <h4>{messages.practice.moduleCompletion.skills}</h4>
                            <ul>
                                {moduleCompletion.skills.map(skill => (
                                    <li key={skill}>{skill}</li>
                                ))}
                            </ul>
                        </section>
                    )}
                    {moduleCompletion && module && (
                        <ModuleCompletionCard
                            moduleId={module.id}
                            moduleTitle={module.title}
                            skills={moduleCompletion.skills}
                            storyEnabled={storyEnabled}
                        />
                    )}
                    {moduleCompletion?.scene && moduleCompletion.scene.length > 0 && storyEnabled && module && (
                        <ModuleCompletionScene
                            key={module.id}
                            moduleId={module.id}
                            moduleTitle={module.title}
                            scene={moduleCompletion.scene}
                            database={database}
                        />
                    )}
                    {moduleCompletion && storyEnabled && module && (
                        <SamBreak key={'sam-break-' + module.id} moduleId={module.id} />
                    )}
                    {result.status === 'failed-tests' && (
                        <p>
                            {goals
                                ? goals.failed
                                : failedInput === undefined
                                  ? messages.practice.taskFailed
                                  : messages.practice.otherInputFailed}
                        </p>
                    )}
                    {goals && (
                        <ul className="terminal-goals">
                            {result.tests.map(test => (
                                <li key={test.name} data-passed={test.passed}>
                                    <strong>
                                        {test.passed
                                            ? goals.done
                                            : goals.left}
                                    </strong>{' '}
                                    {test.expected}
                                    {!test.passed && test.actual !== null && (
                                        <span className="page-goal-now">{test.actual}</span>
                                    )}
                                </li>
                            ))}
                        </ul>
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
                            <pre className="stdout">{alignOutput(result.stdout, language)}</pre>
                        </>
                    )}
                    <ProgramPictures pictures={result.pictures} />
                    {result.diagnostics.map((diagnostic, i) => {
                        const explanation = explainCompileError(diagnostic);
                        return (
                            <div key={i}>
                                {explanation && <p className="compile-explanation">{explanation}</p>}
                                <button
                                    className={diagnostic.severity === 'Warning' ? 'diagnostic is-warning' : 'diagnostic'}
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
                            </div>
                        );
                    })}
                    {!goals &&
                        result.tests
                            .filter(test => !test.passed)
                            .map(test => {
                                const expectedOutput = String(test.expected);
                                const actualOutput = test.actual === null ? undefined : String(test.actual);
                                const difference =
                                    !test.error && actualOutput !== undefined
                                        ? findOutputDifference(expectedOutput, actualOutput)
                                        : null;
                                return (
                                    <div key={test.name}>
                                        {difference && (
                                            <>
                                                <p className="output-difference">
                                                    {messages.practice.firstOutputDifference(difference.line)}{' '}
                                                    {difference.hints.map(getDifferenceHint).join(' ')}
                                                </p>
                                                <div className="output-whitespace-control">
                                                    <Button
                                                        aria-pressed={showWhitespace}
                                                        onClick={() =>
                                                            setShowWhitespaceFor(showWhitespace ? null : result.id)
                                                        }
                                                    >
                                                        {showWhitespace
                                                            ? messages.practice.hideOutputWhitespace
                                                            : messages.practice.showOutputWhitespace}
                                                    </Button>
                                                    {showWhitespace && (
                                                        <span>{messages.practice.outputWhitespaceLegend}</span>
                                                    )}
                                                </div>
                                            </>
                                        )}
                                        {testCount > 1 && (
                                            <h3 className="case-kind">
                                                {test.input
                                                    ? messages.practice.additionalTest
                                                    : messages.practice.publicTest}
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
                                                        <pre>
                                                            {renderComparedOutput(
                                                                showWhitespace
                                                                    ? expectedOutput
                                                                    : alignOutput(expectedOutput, language),
                                                                difference?.line,
                                                                undefined,
                                                                showWhitespace,
                                                            )}
                                                        </pre>
                                                    </div>
                                                    <div>
                                                        {messages.practice.actual}
                                                        <pre>
                                                            {actualOutput !== undefined
                                                                ? renderComparedOutput(
                                                                      showWhitespace
                                                                          ? actualOutput
                                                                          : alignOutput(actualOutput, language),
                                                                      difference?.line,
                                                                      messages.practice.noOutput,
                                                                      showWhitespace,
                                                                  )
                                                                : messages.practice.noOutput}
                                                        </pre>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                    {!goals && testCount > 1 && result.tests.some(test => !test.passed && !test.input) && (
                        <p>{messages.practice.additionalNotRun}</p>
                    )}
                    <ProgramError result={result} />
                    {canOfferHelp && result.status !== 'passed' && helpStep === null && (
                        <Button onClick={() => setHelpStep('goal')}>{messages.practice.struggleHelp.start}</Button>
                    )}
                    {helpStep && result.status !== 'passed' && (
                        <section className="struggle-help" aria-labelledby="struggle-help-title" aria-live="polite">
                            <h3 id="struggle-help-title">{messages.practice.struggleHelp.title}</h3>
                            {helpStep === 'goal' && (
                                <>
                                    <p>{purpose || messages.practice.struggleHelp.goalFallback}</p>
                                    <Button onClick={() => setHelpStep(nextStruggleHelpStep(helpStep))}>
                                        {messages.practice.struggleHelp.showLocation}
                                    </Button>
                                </>
                            )}
                            {helpStep === 'diagnosis' && (
                                <>
                                    {firstDiagnostic ? (
                                        <>
                                            <p>{messages.practice.struggleHelp.diagnostic(firstDiagnostic.line)}</p>
                                            <Button onClick={() => onNavigateToDiagnostic(firstDiagnostic)}>
                                                {messages.practice.struggleHelp.goToDiagnostic}
                                            </Button>
                                        </>
                                    ) : outputDifference ? (
                                        <p>{messages.practice.struggleHelp.outputDifference(outputDifference.line)}</p>
                                    ) : (
                                        <p>{messages.practice.struggleHelp.checkResult}</p>
                                    )}
                                    <Button onClick={() => setHelpStep(nextStruggleHelpStep(helpStep))}>
                                        {messages.practice.struggleHelp.showHint}
                                    </Button>
                                </>
                            )}
                            {helpStep === 'hint' && (
                                <>
                                    <p>{messages.practice.struggleHelp.hintNote}</p>
                                    <Button
                                        onClick={() => {
                                            onOpenHint?.();
                                            setHelpStep(nextStruggleHelpStep(helpStep));
                                        }}
                                    >
                                        {onOpenHint
                                            ? messages.practice.struggleHelp.openNextHint
                                            : messages.practice.struggleHelp.continue}
                                    </Button>
                                </>
                            )}
                            {helpStep === 'retry' && (
                                <>
                                    <p>{messages.practice.struggleHelp.retryNote}</p>
                                    {onRestartFromBlank && (
                                        <Button onClick={onRestartFromBlank}>
                                            {messages.practice.struggleHelp.restartFromBlank}
                                        </Button>
                                    )}
                                </>
                            )}
                        </section>
                    )}
                    {result.status === 'passed' && explanation && (
                        <details key={result.id} className="task-explanation">
                            <summary>{messages.practice.explanation}</summary>
                            <SafeMarkdown>{explanation}</SafeMarkdown>
                            {helpStep && onRestartFromBlank && (
                                <Button onClick={onRestartFromBlank}>
                                    {messages.practice.struggleHelp.restartFromBlank}
                                </Button>
                            )}
                        </details>
                    )}
                    {result.status === 'passed' && storyAfter && <StoryAfter line={storyAfter} />}
                    {result.status === 'passed' && next && !offerPause && (
                        <a className="button-primary result-next" href={next.href}>
                            {messages.practice.nextStep[next.kind](next.title)}
                        </a>
                    )}
                    {result.status === 'passed' && offerPause && !busy && <PauseOffer key={result.id} next={next} />}
                    {result.status === 'passed' && requestOffer && (
                        <p className="request-offer">
                            <a href={`/practice/${requestOffer.id}`}>
                                {messages.practice.requestOffer(
                                    messages.companions.crew[requestOffer.speaker].name,
                                    requestOffer.title,
                                )}
                            </a>
                        </p>
                    )}
                    {/* After the next step, so that it stays first in the Tab order. */}
                    {moduleCompletion && module && <SupportOffer key={`support-${module.id}`} moduleId={module.id} />}
                    <div className="duration">
                        {result.durationMs} {messages.practice.milliseconds}
                    </div>
                </div>
            )}
        </section>
    );
}
