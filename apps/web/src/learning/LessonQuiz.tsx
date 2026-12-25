import {useId, useState} from 'react';
import {messages} from '../locales/index.ts';
import type {Quiz} from './quiz.ts';

/** Renders `inline code` in short texts that are not parsed as Markdown. */
export function InlineText({children}: {children: string}) {
    return children.split('`').map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : part));
}

export function LessonQuiz({quiz}: {quiz: Quiz}) {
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
