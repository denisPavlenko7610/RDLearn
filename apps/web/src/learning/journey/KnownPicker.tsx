import type {StartAnswers} from '../../infrastructure/progress/start-repository';
import {KnownOutcome} from './KnownOutcome';
import {findKnownLanguage, LanguagePicker} from './LanguagePicker';
import {TechnologyPicker} from './TechnologyPicker';
import './known-picker.css';

/** The language first; frameworks and platforms only for those who already know some language. */
export function KnownPicker({answers, onChange}: {answers: StartAnswers; onChange: (change: StartAnswers) => void}) {
    const language = findKnownLanguage(answers);
    return (
        <div className="known-picker">
            <LanguagePicker answers={answers} onChange={onChange} />
            <div aria-live="polite">
                <KnownOutcome language={language} />
            </div>
            {language !== undefined && language !== 'none' && (
                <TechnologyPicker
                    known={answers.technologies ?? []}
                    onChange={technologies => onChange({technologies})}
                />
            )}
        </div>
    );
}
