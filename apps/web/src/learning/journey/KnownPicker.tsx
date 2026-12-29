import type {StartAnswers} from '../../infrastructure/progress/start-repository';
import {LanguagePicker} from './LanguagePicker';
import {TechnologyPicker} from './TechnologyPicker';

/** The language first; frameworks and platforms only for those who already know some language. */
export function KnownPicker({answers, onChange}: {answers: StartAnswers; onChange: (change: StartAnswers) => void}) {
    const knowsLanguage = answers.language !== undefined && answers.language !== 'none';
    return (
        <>
            <LanguagePicker answers={answers} onChange={onChange} />
            {knowsLanguage && (
                <TechnologyPicker
                    known={answers.technologies ?? []}
                    onChange={technologies => onChange({technologies})}
                />
            )}
        </>
    );
}
