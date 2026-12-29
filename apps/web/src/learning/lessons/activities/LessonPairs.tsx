import {useState} from 'react';
import {messages} from '../../../locales/index.ts';
import {getStartOrder, looksLikeCode, type Pairs} from './light-steps.ts';
import {InlineText, LessonStepFrame} from '../LessonStepFrame';

type Side = 'concept' | 'example';

/** Two presses connect a concept with an example; a press on a connected one takes the pair apart. */
export function LessonPairs({step}: {step: Pairs}) {
    const [examples] = useState(() => getStartOrder(step.pairs.map(pair => pair.example)));
    /** Pairs of indexes [concept, example] in the order they were made. */
    const [links, setLinks] = useState<(readonly [number, number])[]>([]);
    const [picked, setPicked] = useState<{side: Side; index: number} | null>(null);
    const [announced, setAnnounced] = useState('');
    const complete = links.length === step.pairs.length;
    const solved = complete && links.every(([concept, example]) => concept === example);

    function findLink(side: Side, index: number) {
        return links.findIndex(link => link[side === 'concept' ? 0 : 1] === index);
    }

    function press(side: Side, index: number) {
        const linked = findLink(side, index);
        if (linked >= 0) {
            setLinks(links.filter((_, position) => position !== linked));
            setPicked(null);
            setAnnounced(messages.lesson.pairs.undone);
        } else if (picked && picked.side !== side) {
            const link = side === 'concept' ? ([index, picked.index] as const) : ([picked.index, index] as const);
            setLinks([...links, link]);
            setPicked(null);
            setAnnounced(messages.lesson.pairs.done(step.pairs[link[0]].concept, step.pairs[link[1]].example));
        } else {
            setPicked(picked?.index === index ? null : {side, index});
            setAnnounced('');
        }
    }

    function renderButton(side: Side, index: number) {
        const linked = findLink(side, index);
        const text = step.pairs[index][side];
        return (
            <button
                key={index}
                type="button"
                aria-pressed={linked >= 0 || (picked?.side === side && picked.index === index)}
                className={complete ? (solved ? 'correct' : 'wrong') : undefined}
                onClick={() => press(side, index)}
            >
                {looksLikeCode(text) ? (
                    <code>{text}</code>
                ) : (
                    <span>
                        <InlineText>{text}</InlineText>
                    </span>
                )}
                {linked >= 0 && <span className="lesson-pairs-number">{messages.lesson.pairs.number(linked + 1)}</span>}
            </button>
        );
    }

    return (
        <LessonStepFrame
            className="lesson-pairs"
            label={messages.lesson.pairs.label}
            question={step.question}
            result={
                complete && (
                    <>
                        <strong>{solved ? messages.lesson.quizCorrect : messages.lesson.pairs.wrong}</strong>{' '}
                        <InlineText>{step.explanation}</InlineText>
                    </>
                )
            }
        >
            <div className="lesson-pairs-columns">
                <div>{step.pairs.map((_, index) => renderButton('concept', index))}</div>
                <div>{examples.map(index => renderButton('example', index))}</div>
            </div>
            <p className="visually-hidden" aria-live="polite">
                {announced}
            </p>
        </LessonStepFrame>
    );
}
