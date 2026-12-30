import {useState} from 'react';
import {messages} from '../../../locales/index.ts';
import type {Bug} from './light-steps.ts';
import {InlineText, LessonStepFrame} from '../LessonStepFrame';

export function LessonBug({step}: {step: Bug}) {
    const [selected, setSelected] = useState<number | null>(null);
    const solved = selected === step.bug;

    return (
        <LessonStepFrame
            className="lesson-bug"
            label={messages.lesson.bug.label}
            question={step.question}
            result={
                selected !== null && (
                    <>
                        <strong>{solved ? messages.lesson.quizCorrect : messages.lesson.bug.wrong}</strong>{' '}
                        <InlineText>{step.explanation}</InlineText>
                    </>
                )
            }
        >
            <div className="lesson-bug-lines">
                {step.lines.map((line, index) =>
                    line.trim() ? (
                        <button
                            key={index}
                            type="button"
                            aria-pressed={selected === index}
                            className={selected === index ? (solved ? 'correct' : 'wrong') : undefined}
                            onClick={() => setSelected(index)}
                        >
                            <span className="lesson-bug-number">{index + 1}</span> <code>{line}</code>
                        </button>
                    ) : (
                        <span key={index} className="lesson-bug-gap" />
                    ),
                )}
            </div>
        </LessonStepFrame>
    );
}
