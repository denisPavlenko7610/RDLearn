import {useId, type ReactNode} from 'react';

/** `code` and **bold** in a line of a lesson step, the only marks such a line may have. */
export function InlineText({children}: {children: string}): ReactNode {
    return children.split(/(`[^`]*`|\*\*(?=\S)(?:`[^`]*`|[^`])+?\*\*)/).map((part, index) => {
        if (index % 2 === 0) return part;
        if (part.startsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>;
        return (
            <strong key={index}>
                <InlineText>{part.slice(2, -2)}</InlineText>
            </strong>
        );
    });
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
