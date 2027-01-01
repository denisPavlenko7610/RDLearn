import {createContext, useContext, useId, useState, type ReactNode} from 'react';
import {messages} from '../../../locales/index.ts';
import {SafeMarkdown} from '../../content/SafeMarkdown';
import {useStartAnswers} from '../../journey/useStartAnswers';
import {findKnownSubjects} from '../../known-subjects.ts';
import {isLanguageId} from '../../languages.ts';
import {isTechnologyId, subjectCode, subjectName, type LessonSubjectId, type SubjectId} from '../../technologies.ts';
import {InlineText} from '../LessonStepFrame';
import {comparableWith, type Comparison} from './compare.ts';
import '../../journey/technology-picker.css';
import './lesson-compare.css';

/** Code with longer lines does not fit two columns and goes one under the other. */
const maxColumnLine = 34;

function isWide(...codes: string[]): boolean {
    return codes.some(code => code.split('\n').some(line => line.replaceAll('\t', '    ').length > maxColumnLine));
}

const settingsHref = '/settings#settings-language-title';

const ArticleContext = createContext(false);

export function ArticleComparisons({children}: { children: ReactNode }) {
    return <ArticleContext value={true}>{children}</ArticleContext>;
}

function Code({subject, code}: { subject: LessonSubjectId; code: string }) {
    return (
        <div>
            <p className="lesson-compare-language">{subjectName(subject)}</p>
            <SafeMarkdown>{'```' + subjectCode(subject) + '\n' + code + '\n```'}</SafeMarkdown>
        </div>
    );
}

/** The same code in the language or framework the learner already knows. Newcomers never see it. */
export function LessonCompare({comparison}: { comparison: Comparison }) {
    const answers = useStartAnswers();
    const inArticle = useContext(ArticleContext);
    const [choice, setChoice] = useState<SubjectId>();
    const group = useId();
    if (!answers) return null;
    const text = messages.lesson.compare;
    const kind = text[isTechnologyId(comparison.subject) ? 'technology' : 'language'];
    const candidates = comparableWith(comparison.subject);
    const subjects = findKnownSubjects(answers, candidates);
    if (!subjects) {
        return (
            <p className="lesson-compare-offer">
                {kind.offer} <a href={settingsHref}>{kind.choose}</a>
            </p>
        );
    }
    if (!subjects.length) return null;
    const languages = inArticle && !isTechnologyId(comparison.subject)
        ? candidates.filter(id => comparison.versions[id])
        : [];
    const known = choice && (languages.length ? languages : subjects).includes(choice) ? choice : subjects[0];
    const version = known && comparison.versions[known];
    if (!version) return null;

    return (
        <aside className="lesson-step lesson-compare" aria-label={text.label(subjectName(known))}>
            <div className="lesson-compare-head">
                <p className="lesson-step-label">{text.label(subjectName(known))}</p>
                {languages.length > 1 ? (
                    <label>
                        {text.switch}{' '}
                        <select value={known} onChange={event => {
                            const id = event.target.value;
                            if (isLanguageId(id)) setChoice(id);
                        }}>
                            {languages.map(id => <option key={id} value={id}>{subjectName(id)}</option>)}
                        </select>
                    </label>
                ) : (
                    <a href={settingsHref}>{kind.change}</a>
                )}
            </div>
            {subjects.length > 1 && (
                <fieldset className="lesson-compare-choice">
                    <legend className="visually-hidden">{text.switch}</legend>
                    {subjects.map(id => (
                        <label key={id}>
                            <input type="radio" name={group} checked={id === known} onChange={() => setChoice(id)}/>
                            {subjectName(id)}
                        </label>
                    ))}
                </fieldset>
            )}
            <div className={'lesson-compare-codes' + (isWide(version.code, comparison.code) ? ' is-wide' : '')}>
                <Code subject={known} code={version.code}/>
                <Code subject={comparison.subject} code={comparison.code}/>
            </div>
            <p className="lesson-compare-note" aria-live="polite">
                <InlineText>{version.note}</InlineText>
            </p>
        </aside>
    );
}