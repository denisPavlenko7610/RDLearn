import {useState, type FormEvent} from 'react';
import {Button, TextInput} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import './ReplayInput.css';

interface ReplayInputProps {
    answers: readonly string[];
    busy: boolean;
    disabled: boolean;
    pending: boolean;
    finished: boolean;
    onAnswer: (answer: string) => void;
    onReset: () => void;
}

export function ReplayInput({answers, busy, disabled, pending, finished, onAnswer, onReset}: ReplayInputProps) {
    const [answer, setAnswer] = useState('');
    const unavailable = disabled || busy || pending;

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const value = Number(answer);
        if (!answer.trim() || !Number.isSafeInteger(value) || value < -2147483648 || value > 2147483647) return;
        onAnswer(String(value));
        setAnswer('');
    };

    const reset = () => {
        setAnswer('');
        onReset();
    };

    return (
        <section className="replay-input-panel panel" aria-labelledby="replay-input-title">
            <div>
                <h2 id="replay-input-title">{messages.practice.replayInputTitle}</h2>
                <p>{messages.practice.replayInputDescription}</p>
            </div>
            {answers.length > 0 && <p className="replay-input-history">{messages.practice.replayInputHistory(answers)}</p>}
            {finished && <p role="status">{messages.practice.replayInputFinished}</p>}
            {!finished && (
                <form className="replay-input-form" onSubmit={submit}>
                    <label htmlFor="replay-answer">{messages.practice.replayInputLabel}</label>
                    <TextInput
                        id="replay-answer"
                        type="number"
                        min={-2147483648}
                        max={2147483647}
                        step={1}
                        required
                        value={answer}
                        disabled={unavailable}
                        placeholder={messages.practice.replayInputPlaceholder}
                        onChange={event => setAnswer(event.currentTarget.value)}
                    />
                    <Button type="submit" variant="primary" disabled={unavailable || !answer.trim()}>
                        {pending || busy ? messages.practice.running : messages.practice.replayInputSend}
                    </Button>
                </form>
            )}
            <div className="replay-input-actions">
                <Button onClick={reset} disabled={busy || pending || answers.length === 0}>
                    {messages.practice.replayInputReset}
                </Button>
                <p>{messages.practice.replayInputCheckNote}</p>
            </div>
        </section>
    );
}