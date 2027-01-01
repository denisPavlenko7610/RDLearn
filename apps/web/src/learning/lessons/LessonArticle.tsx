import {
    isRunnerLanguage,
    runnerLanguages,
    type RunnerLanguage,
} from '../../../../../packages/runner-protocol/languages.ts';
import {
    Children,
    createContext,
    lazy,
    Suspense,
    useContext,
    useEffect,
    useId,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import {CharacterArt} from '../../components/companions/CharacterArt';
import type {CompanionName} from '../story/companion-talk';
import type {Components, ExtraProps} from 'react-markdown';
import {ProgramError} from '../../components/ProgramError';
import {ProgramPictures} from '../../practice/components/ProgramPictures';
import {Button} from '../../components/ui';
import {alignOutput} from '../../practice/database/align-output';
import {DatabaseTables} from '../../practice/database/DatabaseTables';
import {visualKinds} from '../visual/kinds.ts';
import {messages} from '../../locales/index.ts';
import {LessonBug} from './activities/LessonBug';
import {LessonCompare} from './activities/LessonCompare';
import {LessonFill} from './activities/LessonFill';
import {LessonOrder} from './activities/LessonOrder';
import {parseAsk} from './activities/ask.ts';
import {LessonAsk} from './activities/LessonAsk';
import {LessonPairs} from './activities/LessonPairs';
import {LessonPredict} from './activities/LessonPredict';
import {LessonQuiz} from './activities/LessonQuiz';
import {LessonTalk} from './activities/LessonTalk';
import {parseBug, parseFill, parseOrder, parsePairs, parsePredict, parseTalk} from './activities/light-steps.ts';
import {parseCompare} from './activities/compare.ts';
import {LessonWork} from './activities/LessonWork';
import {LiveExample} from './activities/LiveExample';
import {PageExample} from './activities/PageExample';
import {ProjectFile} from './activities/ProjectFile';
import {livePageKinds} from '../../../../../packages/live-page/kinds.ts';
import {findLivePageKind} from '../../practice/live-page/live-page-kind.ts';
import {parseWork} from './activities/work.ts';
import {parseQuiz} from './activities/quiz.ts';
import {ServerAnswers} from './ServerAnswers';
import {SafeMarkdown} from '../content/SafeMarkdown';
import {LessonRunnerContext, useLessonRunner} from './useLessonRunner';
import {ExampleCodeActions} from './ExampleCodeActions';

const LessonVisual = lazy(() => import('../visual/LessonVisual'));

type MarkdownElement = NonNullable<ExtraProps['node']>;
const PreloadContext = createContext(false);

function getText(node: MarkdownElement): string {
    return node.children
        .map(child => (child.type === 'text' ? child.value : child.type === 'element' ? getText(child) : ''))
        .join('');
}

interface RunnableExampleProps {
    source: string;
    /** What is sent to the server that the code starts. */
    requests?: string;
    broken: boolean;
    children: ReactNode;
}

function RunnableExample({source, requests: initialRequests = '', broken, children}: RunnableExampleProps) {
    const runner = useContext(LessonRunnerContext);
    const waitForPreload = useContext(PreloadContext);
    const id = useId();
    const [code, setCode] = useState(source);
    const [requests, setRequests] = useState(initialRequests);
    const [editing, setEditing] = useState(false);
    if (!runner) return <pre>{children}</pre>;

    const active = runner.activeId === id;
    const result = active ? undefined : runner.results[id];

    return (
        <div className="lesson-example">
            <p className="lesson-example-title">
                {broken ? messages.lesson.brokenExample : messages.lesson.runnableExample}
            </p>
            {editing ? (
                <textarea
                    className="lesson-example-editor"
                    aria-label={messages.lesson.exampleCode}
                    rows={code.split('\n').length + 1}
                    value={code}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                    autoFocus
                    onChange={event => setCode(event.currentTarget.value)}
                />
            ) : (
                <pre>{children}</pre>
            )}
            {initialRequests && (
                <>
                    <p className="lesson-example-title">{messages.lesson.requests}</p>
                    {editing ? (
                        <textarea
                            className="lesson-example-editor"
                            aria-label={messages.lesson.requests}
                            rows={requests.split('\n').length + 1}
                            value={requests}
                            spellCheck={false}
                            autoCapitalize="off"
                            autoCorrect="off"
                            onChange={event => setRequests(event.currentTarget.value)}
                        />
                    ) : (
                        <pre>{requests}</pre>
                    )}
                </>
            )}
            <div className="lesson-example-actions">
                <ExampleCodeActions
                    source={code}
                    playgroundLanguage={runner.language === 'csharp' ? 'csharp' : undefined}
                />
                {active ? (
                    <Button variant="stop" onClick={runner.stop}>
                        {messages.practice.stop}
                    </Button>
                ) : (
                    <Button
                        variant="primary"
                        disabled={runner.activeId !== null || (waitForPreload && !runner.ready)}
                        onClick={() => runner.run(id, code, requests)}
                    >
                        <span aria-hidden="true">▶</span> {messages.practice.run}
                    </Button>
                )}
                {!editing && <Button onClick={() => setEditing(true)}>{messages.lesson.editExample}</Button>}
                {editing && (
                    <Button
                        disabled={active}
                        onClick={() => {
                            setCode(source);
                            setRequests(initialRequests);
                            setEditing(false);
                        }}
                    >
                        {messages.lesson.restoreExample}
                    </Button>
                )}
            </div>
            <div className="lesson-example-result" aria-live="polite">
                {active &&
                    (runner.startupFailed ? (
                        <p>
                            {messages.practice.runnerLoadError(runner.language)}{' '}
                            <Button onClick={runner.retry}>{messages.practice.retryRunner}</Button>
                        </p>
                    ) : (
                        <p>
                            {runner.ready
                                ? messages.lesson.exampleRunning
                                : messages.lesson.exampleLoading(runner.language)}
                        </p>
                    ))}
                {result && (
                    <>
                        {result.stdout &&
                            (initialRequests ? (
                                <ServerAnswers output={result.stdout} />
                            ) : (
                                <pre className="lesson-example-output">
                                    {alignOutput(result.stdout, runner.language)}
                                </pre>
                            ))}
                        {result.diagnostics.map((diagnostic, index) => (
                            <p
                                className={
                                    diagnostic.severity === 'Warning'
                                        ? 'lesson-example-warning'
                                        : 'lesson-example-error'
                                }
                                key={index}
                            >
                                {messages.lesson.exampleDiagnostic(diagnostic.line, diagnostic.message)}
                            </p>
                        ))}
                        <ProgramError result={result} />
                        <ProgramPictures pictures={result.pictures} />
                        {result.status === 'success' && !result.stdout && !result.pictures && (
                            <p>{messages.lesson.exampleNoOutput}</p>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

const noHiddenSteps: ReadonlySet<string> = new Set();
const HiddenStepsContext = createContext(noHiddenSteps);
const StoryPortraitContext = createContext<CompanionName | undefined>(undefined);

/** Steps that are not open yet stay in the page, so their examples and answers keep their state. */
function LessonSection({step, children}: {step: string; children: ReactNode}) {
    const hiddenSteps = useContext(HiddenStepsContext);
    const portrait = useContext(StoryPortraitContext);
    if (portrait && step === messages.lesson.storyStep) {
        const [heading, ...story] = Children.toArray(children);
        return (
            <section className="lesson-manga" hidden={hiddenSteps.has(step)}>
                <div className="lesson-manga-city">{heading}</div>
                <div className="lesson-manga-dialogue">
                    <CharacterArt name={portrait} mood="happy" />
                    <div>{story}</div>
                </div>
            </section>
        );
    }
    return (
        <section
            className={step === messages.lesson.summaryStep ? 'lesson-summary' : undefined}
            hidden={hiddenSteps.has(step)}
        >
            {children}
        </section>
    );
}

/** A small step inside a chapter. */
function LessonPiece({id, children}: {id: string; children: ReactNode}) {
    const hiddenSteps = useContext(HiddenStepsContext);
    return (
        <div id={id} className="lesson-piece" tabIndex={-1} hidden={hiddenSteps.has(id)}>
            {children}
        </div>
    );
}

function CopyableCode({source, children}: {source: string; children: ReactNode}) {
    return (
        <div className="lesson-code">
            <div className="lesson-example-actions lesson-code-actions">
                <ExampleCodeActions source={source}/>
            </div>
            <pre>{children}</pre>
        </div>
    );
}

const lessonComponents: Components = {
    div({node, children}) {
        return <LessonPiece id={String(node?.properties.dataPiece)}>{children}</LessonPiece>;
    },
    section({node, children}) {
        return <LessonSection step={String(node?.properties.dataStep)}>{children}</LessonSection>;
    },
    pre({node, children}) {
        const code = node?.children[0];
        if (code?.type !== 'element') return <pre>{children}</pre>;

        const source = getText(code).replace(/\n$/, '');
        const classNames = Array.isArray(code.properties.className) ? code.properties.className : [];
        const meta = (code.data?.meta ?? '').split(/\s+/);

        if (classNames.includes('language-quiz')) {
            const quiz = parseQuiz(source);
            return quiz && <LessonQuiz quiz={quiz} />;
        }
        if (classNames.includes('language-predict')) {
            const predict = parsePredict(source);
            return predict && <LessonPredict predict={predict} />;
        }
        if (classNames.includes('language-ask')) {
            const ask = parseAsk(source);
            return ask && <LessonAsk ask={ask} />;
        }
        if (classNames.includes('language-order')) {
            const step = parseOrder(source);
            return step && <LessonOrder step={step} />;
        }
        if (classNames.includes('language-fill')) {
            const fill = parseFill(source);
            return fill && <LessonFill fill={fill} />;
        }
        if (classNames.includes('language-bug')) {
            const step = parseBug(source);
            return step && <LessonBug step={step} />;
        }
        if (classNames.includes('language-pairs')) {
            const step = parsePairs(source);
            return step && <LessonPairs step={step} />;
        }
        if (classNames.includes('language-compare')) {
            const comparison = parseCompare(meta[0], source);
            return comparison && <LessonCompare comparison={comparison} />;
        }
        if (classNames.includes('language-work')) {
            const note = parseWork(source);
            return note && <LessonWork note={note} />;
        }
        const visual = visualKinds.find(kind => classNames.includes('language-' + kind));
        if (visual) {
            return (
                <Suspense fallback={<div className="lesson-step lesson-visual-loading" />}>
                    <LessonVisual kind={visual} name={meta[0]} source={source} />
                </Suspense>
            );
        }
        if (classNames.includes('language-talk')) {
            const talk = parseTalk(source);
            return talk && <LessonTalk talk={talk} />;
        }
        const page = livePageKinds.find(kind => classNames.includes('language-' + kind));
        if (page && meta.includes('run')) {
            const kind = findLivePageKind(page, source);
            if (kind)
                return (
                    <LiveExample source={source} kind={kind}>
                        {children}
                    </LiveExample>
                );
            return <PageExample source={source} resizable={meta.includes('resize')} />;
        }
        if (
            Object.keys(runnerLanguages).some(language => classNames.includes('language-' + language)) &&
            meta.includes('run')
        ) {
            return (
                <RunnableExample
                    source={source}
                    requests={code.properties.dataRequests?.toString()}
                    broken={meta.includes('broken') || meta.includes('crash')}
                >
                    {children}
                </RunnableExample>
            );
        }
        if (classNames.some(name => /^language-(?:sql|postgres)$/.test(name)) && meta.includes('database')) {
            return <DatabaseTables source={source} title={messages.lesson.databaseTables} />;
        }
        if (meta[0] === 'file' || meta[0] === 'change') {
            return (
                <ProjectFile path={meta[1]} source={source} marks={code.properties.dataMarks?.toString()}>
                    {children}
                </ProjectFile>
            );
        }
        if (meta.includes('output')) {
            return (
                <details className="lesson-output">
                    <summary>{messages.lesson.showOutput}</summary>
                    <pre>{children}</pre>
                </details>
            );
        }
        return <CopyableCode source={source}>{children}</CopyableCode>;
    },
};

function findExampleLanguage(markdown: string): RunnerLanguage {
    const languages = [...markdown.matchAll(/^```(\w+) run/gm)].map(match => match[1]);
    return languages.find(isRunnerLanguage) ?? 'csharp';
}

/** The tables that every SQL example of the lesson starts with. */
function findDatabase(markdown: string): string | undefined {
    return /^```(?:sql|postgres) database\r?\n([\s\S]*?)^```/m.exec(markdown)?.[1];
}

export function LessonArticle({
    markdown,
    hiddenSteps = noHiddenSteps,
    preload = false,
    children,
    storyPortrait,
}: {
    markdown: string;
    children?: ReactNode;
    storyPortrait?: CompanionName;
    hiddenSteps?: ReadonlySet<string>;
    /** Loads C# right away and shows how the loading goes. */
    preload?: boolean;
}) {
    // A lesson teaches one language, so one runner serves all its examples.
    const exampleLanguage = findExampleLanguage(markdown);
    const {lessonRunner, frame} = useLessonRunner(exampleLanguage, findDatabase(markdown));
    const preloadRunner = lessonRunner.preload;
    useEffect(() => {
        if (preload) preloadRunner();
    }, [preload, preloadRunner]);
    const body = useMemo(
        () => (
            <SafeMarkdown components={lessonComponents} sections>
                {markdown}
            </SafeMarkdown>
        ),
        [markdown],
    );
    return (
        <LessonRunnerContext value={lessonRunner}>
            {preload && !lessonRunner.ready && (
                <div className="lesson-runner-loading" role="status">
                    {lessonRunner.startupFailed ? (
                        <p>
                            {messages.practice.runnerLoadError(lessonRunner.language)}{' '}
                            <Button onClick={lessonRunner.retry}>{messages.practice.retryRunner}</Button>
                        </p>
                    ) : (
                        <p>
                            <span className="loading-ring" aria-hidden="true" />{' '}
                            {messages.lesson.exampleLoading(lessonRunner.language)}
                        </p>
                    )}
                </div>
            )}
            <PreloadContext value={preload}>
                <article className="lesson-article">
                    <StoryPortraitContext value={storyPortrait}>
                        <HiddenStepsContext value={hiddenSteps}>{body}</HiddenStepsContext>
                    </StoryPortraitContext>
                </article>
            </PreloadContext>
            {children}
            {frame && (
                <iframe
                    ref={frame.ref}
                    className="runner-frame"
                    title={messages.practice.frameTitle(lessonRunner.language)}
                    src={frame.src}
                    onLoad={frame.onLoad}
                />
            )}
        </LessonRunnerContext>
    );
}
