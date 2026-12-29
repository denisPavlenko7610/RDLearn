import {useId, type ReactNode} from 'react';
import type {StartAnswers} from '../../infrastructure/progress/start-repository';
import {messages} from '../../locales/index.ts';
import {languageGroups, languages} from '../languages.ts';
import './language-picker.css';

type Answer = Pick<StartAnswers, 'language' | 'experience'>;

/** One question instead of two: the language also tells whether the learner is a newcomer. */
export function findKnownLanguage({language, experience}: Answer): string | undefined {
    return language ?? (experience === 'new' ? 'none' : undefined);
}

export function LanguagePicker({answers, onChange}: {answers: Answer; onChange: (change: Required<Answer>) => void}) {
    const group = useId();
    const text = messages.start.language;
    const selected = findKnownLanguage(answers);

    function option(id: string, className: string, badge: string, children: ReactNode) {
        return (
            <label key={id} className={'language-option ' + className}>
                <input
                    type="radio"
                    name={group}
                    value={id}
                    checked={selected === id}
                    onChange={() => onChange({language: id, experience: id === 'none' ? 'new' : 'other-language'})}
                />
                <span className="language-badge" aria-hidden="true">
                    {badge}
                </span>
                <span>{children}</span>
            </label>
        );
    }

    return (
        <fieldset className="known-question language-picker">
            <legend>{text.question}</legend>
            <p className="known-hint">{text.hint}</p>
            {option(
                'none',
                'language-option-wide',
                '✦',
                <>
                    <strong>{text.none}</strong>
                    <small>{text.noneHint}</small>
                </>,
            )}
            <p className="known-divider">{text.or}</p>
            {(['web', 'apps', 'systems'] as const).map(kind => (
                <div className="language-group" role="group" aria-label={text.groups[kind]} key={kind}>
                    <p aria-hidden="true">{text.groups[kind]}</p>
                    {languageGroups[kind].map(id =>
                        option(id, 'language-' + id, languages[id].short, <strong>{languages[id].name}</strong>),
                    )}
                </div>
            ))}
            {option(
                'other',
                'language-option-wide',
                '…',
                <>
                    <strong>{text.other}</strong>
                    <small>{text.otherHint}</small>
                </>,
            )}
        </fieldset>
    );
}
