import {useState} from 'react';
import {CharacterArt, useCharactersVisible} from '../../../components/companions/CharacterArt';
import {messages} from '../../../locales/index.ts';
import type {Talk} from './light-steps.ts';
import {InlineText, LessonStepFrame} from '../LessonStepFrame';

/** A choice without a grade. Without the story it is a plain question with no portrait and name. */
export function LessonTalk({talk}: {talk: Talk}) {
    const [selected, setSelected] = useState<number | null>(null);
    const visible = useCharactersVisible();

    return (
        <LessonStepFrame
            className="lesson-talk"
            label={messages.lesson.talk}
            intro={
                visible && (
                    <p className="lesson-talk-speaker">
                        <CharacterArt name={talk.speaker} mood="neutral" />
                        <strong>{messages.companions.crew[talk.speaker].name}</strong>
                    </p>
                )
            }
            question={talk.line}
            result={selected !== null && <InlineText>{talk.options[selected].reaction}</InlineText>}
        >
            <div className="lesson-quiz-options">
                {talk.options.map((option, index) => (
                    <button
                        key={option.answer}
                        type="button"
                        aria-pressed={selected === index}
                        onClick={() => setSelected(index)}
                    >
                        <InlineText>{option.answer}</InlineText>
                    </button>
                ))}
            </div>
        </LessonStepFrame>
    );
}
