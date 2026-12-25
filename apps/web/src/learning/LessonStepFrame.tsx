import {useId, type ReactNode} from 'react';

/** Renders `inline code` in short texts that are not parsed as Markdown. */
export function InlineText({children}: {children: string}) {
    return children.split('`').map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : part));
}

/** Common frame of the light lesson steps: label, question, the answer controls and the announced result. */
export function LessonStepFrame({
    className,
    label,
    intro,
    question,
    result,
    children,
}: {
    className: string;
    label: string;
    intro?: ReactNode;
    question: string;
    result: ReactNode;
    children: ReactNode;
}) {
    const questionId = useId();
    return (
        <section className={`lesson-step ${className}`} aria-labelledby={questionId}>
            <p className="lesson-step-label">{label}</p>
            {intro}
            <p className="lesson-step-question" id={questionId}>
                <InlineText>{question}</InlineText>
            </p>
            {children}
            <div aria-live="polite">{result && <p className="lesson-step-answer">{result}</p>}</div>
        </section>
    );
}
