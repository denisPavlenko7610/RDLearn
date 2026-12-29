import {useState} from 'react';
import {Button} from '../../../components/ui';
import {messages} from '../../../locales/index.ts';
import {getStartOrder, isOrdered, looksLikeCode, type Order} from './light-steps.ts';
import {InlineText, LessonStepFrame} from '../LessonStepFrame';

export function LessonOrder({step}: {step: Order}) {
    const [order, setOrder] = useState(() => getStartOrder(step.lines));
    const [solved, setSolved] = useState<boolean | null>(null);
    const [moved, setMoved] = useState('');

    function move(button: HTMLButtonElement, position: number, shift: -1 | 1) {
        const target = position + shift;
        if (target < 0 || target >= order.length) return;
        const next = [...order];
        [next[position], next[target]] = [next[target], next[position]];
        setOrder(next);
        setSolved(null);
        setMoved(messages.lesson.order.moved(target + 1, order.length));
        // Reordering the DOM drops the focus; give it back to the pressed button.
        requestAnimationFrame(() => button.focus());
    }

    return (
        <LessonStepFrame
            className="lesson-order"
            label={messages.lesson.order.label}
            question={step.question}
            result={
                solved !== null && (
                    <>
                        <strong>{solved ? messages.lesson.quizCorrect : messages.lesson.order.wrong}</strong>{' '}
                        <InlineText>{step.explanation}</InlineText>
                    </>
                )
            }
        >
            <ol className="lesson-order-lines">
                {order.map((line, position) => (
                    <li key={line}>
                        {looksLikeCode(step.lines[line]) ? (
                            <code>{step.lines[line]}</code>
                        ) : (
                            <span>
                                <InlineText>{step.lines[line]}</InlineText>
                            </span>
                        )}
                        <Button
                            aria-label={messages.lesson.order.up(step.lines[line])}
                            aria-disabled={position === 0}
                            onClick={event => move(event.currentTarget, position, -1)}
                        >
                            {messages.lesson.order.upShort}
                        </Button>
                        <Button
                            aria-label={messages.lesson.order.down(step.lines[line])}
                            aria-disabled={position === order.length - 1}
                            onClick={event => move(event.currentTarget, position, 1)}
                        >
                            {messages.lesson.order.downShort}
                        </Button>
                    </li>
                ))}
            </ol>
            <p className="visually-hidden" aria-live="polite">
                {moved}
            </p>
            <Button onClick={() => setSolved(isOrdered(step.lines, order))}>{messages.lesson.order.check}</Button>
        </LessonStepFrame>
    );
}
