import {useId, type ReactNode} from 'react';
import type {StartAnswers} from '../../infrastructure/progress/start-repository';
import {messages} from '../../locales/index.ts';
import {languageIds, languages} from '../languages.ts';
import './language-picker.css';

type Answer = Pick<StartAnswers, 'language' | 'experience'>;

/** One question instead of two: the language also tells whether the learner is a newcomer. */
export function LanguagePicker({answers, onChange}: {answers: Answer; onChange: (change: Required<Answer>) => void}) {
    const group = useId();
    const text = messages.start.language;
    const selected = answers.language ?? (answers.experience === 'new' ? 'none' : undefined);

    function option(id: string, className: string, children: ReactNode) {
        return (
            <label key={id} className={'language-option ' + className}>
                <input
                    type="radio"
                    name={group}
                    value={id}
                    checked={selected === id}
                    onChange={() => onChange({language: id, experience: id === 'none' ? 'new' : 'other-language'})}
                />
                {children}
            </label>
        );
    }

    return (
        <fieldset className="language-picker">
            <legend>{text.question}</legend>
            {option(
                'none',
                'language-option-wide',
                <span>
                    <strong>{text.none}</strong>
                    <small>{text.noneHint}</small>
                </span>,
            )}
            {languageIds.map(id =>
                option(
                    id,
                    'language-' + id,
                    <>
                        <span className="language-badge" aria-hidden="true">
                            {languages[id].short}
                        </span>
                        <span>
                            <strong>{languages[id].name}</strong>
                            <code aria-hidden="true">{languages[id].sample}</code>
                        </span>
                    </>,
                ),
            )}
            {option(
                'other',
                'language-option-wide',
                <span>
                    <strong>{text.other}</strong>
                    <small>{text.otherHint}</small>
                </span>,
            )}
        </fieldset>
    );
}
