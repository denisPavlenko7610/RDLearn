import {useContext, useId, useState, type ReactNode} from 'react';
import type {Components, ExtraProps} from 'react-markdown';
import {ProgramError} from '../components/ProgramError';
import {Button} from '../components/ui';
import {messages} from '../locales/index.ts';
import {parseQuiz, type Quiz} from './quiz.ts';
import {SafeMarkdown} from './SafeMarkdown';
import {LessonRunnerContext, useLessonRunner} from './useLessonRunner';

type MarkdownElement = NonNullable<ExtraProps['node']>;

function getText(node: MarkdownElement): string {
    return node.children
        .map(child => (child.type === 'text' ? child.value : child.type === 'element' ? getText(child) : ''))
        .join('');
}

/** Renders `inline code` in quiz text, which is not parsed as Markdown. */
function InlineText({children}: {children: string}) {
    return children.split('`').map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : part));
}

function RunnableExample({source, broken, children}: {source: string; broken: boolean; children: ReactNode}) {
    const runner = useContext(LessonRunnerContext);
    const id = useId();
    const [code, setCode] = useState(source);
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
            <div className="lesson-example-actions">
                {active ? (
                    <Button variant="stop" onClick={runner.stop}>
                        {messages.practice.stop}
                    </Button>
                ) : (
                    <Button variant="primary" disabled={runner.activeId !== null} onClick={() => runner.run(id, code)}>
                        <span aria-hidden="true">▶</span> {messages.practice.run}
                    </Button>
                )}
                {!editing && <Button onClick={() => setEditing(true)}>{messages.lesson.editExample}</Button>}
                {editing && (
                    <Button
                        disabled={active}
                        onClick={() => {
                            setCode(source);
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
                            {messages.practice.runnerLoadError}{' '}
                            <Button onClick={runner.retry}>{messages.practice.retryRunner}</Button>
                        </p>
                    ) : (
                        <p>{runner.ready ? messages.lesson.exampleRunning : messages.lesson.exampleLoading}</p>
                    ))}
                {result && (
                    <>
                        {result.stdout && <pre className="lesson-example-output">{result.stdout}</pre>}
                        {result.diagnostics.map((diagnostic, index) => (
                            <p className="lesson-example-error" key={index}>
                                {messages.lesson.exampleDiagnostic(diagnostic.line, diagnostic.message)}
                            </p>
                        ))}
                        <ProgramError result={result} />
                        {result.status === 'success' && !result.stdout && <p>{messages.lesson.exampleNoOutput}</p>}
                    </>
                )}
            </div>
        </div>
    );
}

function LessonQuiz({quiz}: {quiz: Quiz}) {
    const [selected, setSelected] = useState<number | null>(null);
    const questionId = useId();
    const solved = selected !== null && quiz.options[selected].correct;

    return (
        <section className="lesson-quiz" aria-labelledby={questionId}>
            <p className="lesson-quiz-label">{messages.lesson.quiz}</p>
            <p className="lesson-quiz-question" id={questionId}>
                <InlineText>{quiz.question}</InlineText>
            </p>
            <div className="lesson-quiz-options">
                {quiz.options.map((option, index) => (
                    <button
                        key={option.text}
                        type="button"
                        aria-pressed={selected === index}
                        className={selected === index ? (option.correct ? 'correct' : 'wrong') : undefined}
                        onClick={() => setSelected(index)}
                    >
                        <InlineText>{option.text}</InlineText>
                    </button>
                ))}
            </div>
            <div aria-live="polite">
                {selected !== null && (
                    <p className="lesson-quiz-answer">
                        <strong>{solved ? messages.lesson.quizCorrect : messages.lesson.quizWrong}</strong>{' '}
                        {solved && <InlineText>{quiz.explanation}</InlineText>}
                    </p>
                )}
            </div>
        </section>
    );
}

const lessonComponents: Components = {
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
        if (classNames.includes('language-csharp') && meta.includes('run')) {
            return (
                <RunnableExample source={source} broken={meta.includes('broken') || meta.includes('crash')}>
                    {children}
                </RunnableExample>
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
        return <pre>{children}</pre>;
    },
};

export function LessonArticle({markdown}: {markdown: string}) {
    const {lessonRunner, frame} = useLessonRunner();
    return (
        <LessonRunnerContext value={lessonRunner}>
            <article className="lesson-article">
                <SafeMarkdown components={lessonComponents}>{markdown}</SafeMarkdown>
            </article>
            {frame && (
                <iframe
                    ref={frame.ref}
                    className="runner-frame"
                    title={messages.practice.frameTitle}
                    src={frame.src}
                    onLoad={frame.onLoad}
                />
            )}
        </LessonRunnerContext>
    );
}
