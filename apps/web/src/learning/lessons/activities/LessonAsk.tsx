import {useId, useState} from 'react';
import {CharacterArt, useCharactersVisible} from '../../../components/companions/CharacterArt';
import {Button} from '../../../components/ui';
import {messages} from '../../../locales/index.ts';
import {SafeMarkdown} from '../../content/SafeMarkdown';
import {InlineText, LessonStepFrame} from '../LessonStepFrame';
import type {Ask} from './ask.ts';
import './lesson-ask.css';

/** The learner compares the answer with the points, nobody else can hear it. */
function AskAnswer({ask, onAnswer}: {ask: Ask; onAnswer?: (correct: boolean) => void}) {
    const text = messages.lesson.ask;
    const [said, setSaid] = useState<ReadonlySet<string>>(new Set());

    function toggle(point: string) {
        const points = new Set(said);
        if (!points.delete(point)) points.add(point);
        setSaid(points);
    }

    return (
        <div className="lesson-ask-answer">
            <p className="lesson-ask-title">{text.strong}</p>
            {ask.answer.map(paragraph => (
                <p key={paragraph}>
                    <InlineText>{paragraph}</InlineText>
                </p>
            ))}
            {ask.code && <SafeMarkdown>{'```' + ask.code.language + '\n' + ask.code.source + '\n```'}</SafeMarkdown>}
            <fieldset>
                <legend>{text.points}</legend>
                {ask.points.map(point => (
                    <label key={point}>
                        <input type="checkbox" checked={said.has(point)} onChange={() => toggle(point)} />
                        <span>
                            <InlineText>{point}</InlineText>
                        </span>
                    </label>
                ))}
                <p role="status">{text.score(said.size, ask.points.length)}</p>
            </fieldset>
            {ask.mistakes.length > 0 && (
                <div className="lesson-ask-mistakes">
                    <p className="lesson-ask-title">{text.mistakes}</p>
                    <ul>
                        {ask.mistakes.map(mistake => (
                            <li key={mistake}>
                                <InlineText>{mistake}</InlineText>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            {ask.next.length > 0 && <p className="lesson-ask-title">{text.next}</p>}
            {ask.next.map(({question, answer}) => (
                <details key={question}>
                    <summary>
                        <InlineText>{question}</InlineText>
                    </summary>
                    <p>
                        <InlineText>{answer}</InlineText>
                    </p>
                </details>
            ))}
            {onAnswer && (
                <div className="lesson-example-actions">
                    <Button onClick={() => onAnswer(true)}>{text.remembered}</Button>
                    <Button onClick={() => onAnswer(false)}>{text.repeat}</Button>
                </div>
            )}
        </div>
    );
}

/** A question of an interview: answer aloud or in a draft, then compare with a strong answer. */
export function LessonAsk({ask, onAnswer}: {ask: Ask; onAnswer?: (correct: boolean) => void}) {
    const text = messages.lesson.ask;
    const [open, setOpen] = useState(false);
    const visible = useCharactersVisible();
    const draftId = useId();

    return (
        <LessonStepFrame
            className="lesson-ask"
            label={text.label(text.levels[ask.level])}
            intro={
                visible &&
                ask.speaker && (
                    <p className="lesson-talk-speaker">
                        <CharacterArt name={ask.speaker} mood="thinking" />
                        <strong>{messages.companions.crew[ask.speaker].name}</strong>
                    </p>
                )
            }
            question={ask.question}
            result={null}
        >
            <div className="lesson-ask-draft">
                <label htmlFor={draftId}>{text.draft}</label>
                <textarea id={draftId} rows={3} />
            </div>
            <Button aria-expanded={open} onClick={() => setOpen(!open)}>
                {open ? text.hide : text.compare}
            </Button>
            {open && <AskAnswer ask={ask} onAnswer={onAnswer} />}
        </LessonStepFrame>
    );
}
