import {useId} from 'react';
import {runnerLanguages, type RunnerLanguage} from '../../../../../packages/runner-protocol/languages.ts';
import {messages} from '../../locales/index.ts';
import './language-choice.css';

interface LanguageChoiceProps {
    languages: readonly RunnerLanguage[];
    value: string;
    onChange: (language: RunnerLanguage) => void;
}

/** The language of the examples and exercises in a course that does not depend on one. */
export function LanguageChoice({languages, value, onChange}: LanguageChoiceProps) {
    const group = useId();
    if (languages.length < 2) return null;
    return (
        <fieldset className="language-choice">
            <legend>{messages.lesson.codeLanguage}</legend>
            {languages.map(language => (
                <label key={language}>
                    <input type="radio" name={group} checked={language === value} onChange={() => onChange(language)} />
                    <span>{runnerLanguages[language].name}</span>
                </label>
            ))}
        </fieldset>
    );
}
