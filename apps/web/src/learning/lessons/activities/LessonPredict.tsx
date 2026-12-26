import {useState} from 'react';
import {Button} from '../../../components/ui';
import {messages} from '../../../locales/index.ts';
import {normalizeOutput, type Predict} from './light-steps.ts';
import {InlineText, LessonStepFrame} from '../LessonStepFrame';

export function LessonPredict({predict, onAnswer}: {predict: Predict; onAnswer?: (correct: boolean) => void}) {
    const [value, setValue] = useState('');
    const [solved, setSolved] = useState<boolean | null>(null);
    const outputLines = predict.answer.split('\n').length;

    return (
        <LessonStepFrame
            className="lesson-predict"
            label={messages.lesson.predict.label}
            question={predict.question}
            result={
                solved !== null && (
                    <>
                        <strong>{solved ? messages.lesson.quizCorrect : messages.lesson.predict.wrong}</strong>{' '}
                        <InlineText>{predict.explanation}</InlineText>
                    </>
                )
            }
        >
            <pre>
                <code>{predict.code}</code>
            </pre>
            <form
                onSubmit={event => {
                    event.preventDefault();
                    if (!value.trim()) return;
                    const correct = normalizeOutput(value) === predict.answer;
                    setSolved(correct);
                    onAnswer?.(correct);
                }}
            >
                <label className="lesson-predict-field">
                    {messages.lesson.predict.field}
                    <textarea
                        rows={outputLines}
                        value={value}
                        spellCheck={false}
                        autoCapitalize="off"
                        autoCorrect="off"
                        onChange={event => {
                            setValue(event.currentTarget.value);
                            setSolved(null);
                        }}
                        onKeyDown={event => {
                            // One line of output: Enter answers, as in a text field.
                            if (event.key === 'Enter' && !event.shiftKey && outputLines === 1) {
                                event.preventDefault();
                                event.currentTarget.form?.requestSubmit();
                            }
                        }}
                    />
                </label>
                <Button type="submit">{messages.lesson.predict.check}</Button>
            </form>
        </LessonStepFrame>
    );
}
