import {useState} from 'react';
import {messages} from '../../../locales/index.ts';
import {getMixedOrder} from './light-steps.ts';
import {InlineText, LessonStepFrame} from '../LessonStepFrame';
import type {Quiz} from './quiz.ts';

export function LessonQuiz({quiz, onAnswer}: {quiz: Quiz; onAnswer?: (correct: boolean) => void}) {
    // Lessons often list the correct option first, so its place must not give the answer away.
    const [order] = useState(() => getMixedOrder(quiz.options.map(option => option.text)));
    const [selected, setSelected] = useState<number | null>(null);
    const solved = selected !== null && quiz.options[selected].correct;

    return (
        <LessonStepFrame
            className="lesson-quiz"
            label={messages.lesson.quiz}
            question={quiz.question}
            result={
                selected !== null && (
                    <>
                        <strong>{solved ? messages.lesson.quizCorrect : messages.lesson.quizWrong}</strong>{' '}
                        {solved && <InlineText>{quiz.explanation}</InlineText>}
                    </>
                )
            }
        >
            <div className="lesson-quiz-options">
                {order.map(index => {
                    const option = quiz.options[index];
                    return (
                        <button
                            key={option.text}
                            type="button"
                            aria-pressed={selected === index}
                            className={selected === index ? (option.correct ? 'correct' : 'wrong') : undefined}
                            onClick={() => {
                                setSelected(index);
                                onAnswer?.(option.correct);
                            }}
                        >
                            <InlineText>{option.text}</InlineText>
                        </button>
                    );
                })}
            </div>
        </LessonStepFrame>
    );
}
