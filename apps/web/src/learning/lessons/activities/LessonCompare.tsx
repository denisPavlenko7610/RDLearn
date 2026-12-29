import {messages} from '../../../locales/index.ts';
import {SafeMarkdown} from '../../content/SafeMarkdown';
import {useStartAnswers} from '../../journey/useStartAnswers';
import {isLanguageId, languages, type LanguageId} from '../../languages.ts';
import {InlineText} from '../LessonStepFrame';
import type {Comparison} from './compare.ts';
import './lesson-compare.css';

const settingsHref = '/settings#settings-language-title';

function Code({language, code}: {language: LanguageId; code: string}) {
    return (
        <div>
            <p className="lesson-compare-language">{languages[language].name}</p>
            <SafeMarkdown>{'```' + language + '\n' + code + '\n```'}</SafeMarkdown>
        </div>
    );
}

/** The same code in the language the learner already knows. Newcomers never see it. */
export function LessonCompare({comparison}: {comparison: Comparison}) {
    const answers = useStartAnswers();
    const text = messages.lesson.compare;
    if (!answers || answers.language === 'none' || answers.experience === 'new') return null;
    if (answers.language === undefined) {
        return (
            <p className="lesson-compare-offer">
                {text.offer} <a href={settingsHref}>{text.choose}</a>
            </p>
        );
    }
    const known = answers.language;
    const version = isLanguageId(known) ? comparison.versions[known] : undefined;
    if (!isLanguageId(known) || !version) return null;

    return (
        <aside className="lesson-step lesson-compare" aria-label={text.label(languages[known].name)}>
            <div className="lesson-compare-head">
                <p className="lesson-step-label">{text.label(languages[known].name)}</p>
                <a href={settingsHref}>{text.change}</a>
            </div>
            <div className="lesson-compare-codes">
                <Code language={known} code={version.code} />
                <Code language={comparison.language} code={comparison.code} />
            </div>
            <p className="lesson-compare-note">
                <InlineText>{version.note}</InlineText>
            </p>
        </aside>
    );
}
