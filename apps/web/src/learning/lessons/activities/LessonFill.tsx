import {useState} from 'react';
import {messages} from '../../../locales/index.ts';
import {getMixedOrder, type Fill} from './light-steps.ts';
import {InlineText, LessonStepFrame} from '../LessonStepFrame';

export function LessonFill({fill, onAnswer}: {fill: Fill; onAnswer?: (correct: boolean) => void}) {
    const [order] = useState(() => getMixedOrder(fill.options));
    const [selected, setSelected] = useState<number | null>(null);
    const solved = selected === 0;

    return (
        <LessonStepFrame
            className="lesson-fill"
            label={messages.lesson.fill.label}
            question={fill.question}
            result={
                selected !== null && (
                    <>
                        <strong>{solved ? messages.lesson.quizCorrect : messages.lesson.fill.wrong}</strong>{' '}
                        <InlineText>{fill.explanation}</InlineText>
                    </>
                )
            }
        >
            <pre>
                <code>
                    {fill.before}
                    <mark className="lesson-fill-blank">
                        {selected === null ? (
                            <>
                                <span aria-hidden="true">____</span>
                                <span className="visually-hidden">{messages.lesson.fill.blank}</span>
                            </>
                        ) : (
                            fill.options[selected]
                        )}
                    </mark>
                    {fill.after}
                </code>
            </pre>
            <div className="lesson-quiz-options">
                {order.map(index => (
                    <button
                        key={fill.options[index]}
                        type="button"
                        aria-pressed={selected === index}
                        className={selected === index ? (solved ? 'correct' : 'wrong') : undefined}
                        onClick={() => {
                            setSelected(index);
                            onAnswer?.(index === 0);
                        }}
                    >
                        <code>{fill.options[index]}</code>
                    </button>
                ))}
            </div>
        </LessonStepFrame>
    );
}
