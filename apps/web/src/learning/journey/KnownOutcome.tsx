import {messages} from '../../locales/index.ts';
import {isLanguageId, languages} from '../languages.ts';

/** Shows at once what the answer changes, so the question does not look like a survey. */
export function KnownOutcome({language}: {language: string | undefined}) {
    const text = messages.start.outcome;
    if (language === undefined) return null;
    if (!isLanguageId(language)) {
        const outcome = language === 'none' ? text.none : text.other;
        return (
            <div className="known-outcome">
                <strong>{outcome.title}</strong>
                <p>{outcome.text}</p>
            </div>
        );
    }
    const known = languages[language];
    const learned = languages[language === 'csharp' ? 'python' : 'csharp'];
    return (
        <div className="known-outcome">
            <strong>{text.language(known.name)}</strong>
            <p>{text.languageText}</p>
            <div className="known-codes">
                <figure>
                    <figcaption>{text.newCode(learned.name)}</figcaption>
                    <code>{learned.sample}</code>
                </figure>
                <figure>
                    <figcaption>{text.knownCode(known.name)}</figcaption>
                    <code>{known.sample}</code>
                </figure>
            </div>
        </div>
    );
}
