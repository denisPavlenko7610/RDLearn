import {useState} from 'react';
import {Icon} from '../../components/Icon';
import {Page, PageHeader, StateCard} from '../../components/Page';
import {Button} from '../../components/ui';
import {messages} from '../../locales/index.ts';
import type {ExerciseDifficulty} from '../../infrastructure/progress/completion-repository';
import {exercisePath, type ExerciseLanguage, type PreviewExerciseLink} from '../../learning/content/preview-content';
import {filterPracticeExercises} from './practice-catalog-filter';
import '../../learning/catalog/course-catalog.css';

const languageLabels: Record<ExerciseLanguage, string> = {
    csharp: 'C#',
    python: 'Python',
    javascript: 'JavaScript',
    typescript: 'TypeScript',
};

export function PracticeCatalog({exercises}: {exercises: PreviewExerciseLink[]}) {
    const [language, setLanguage] = useState<ExerciseLanguage | 'all'>('all');
    const [difficulty, setDifficulty] = useState<ExerciseDifficulty | 'all'>('all');
    const availableLanguages = [...new Set(exercises.map(exercise => exercise.language))];
    const filteredExercises = filterPracticeExercises(exercises, language, difficulty);

    function resetFilters() {
        setLanguage('all');
        setDifficulty('all');
    }

    return (
        <Page className="course-catalog practice-catalog" crumbs={[{label: messages.practiceCatalog.title}]}>
            <PageHeader
                character="aravind"
                title={messages.practiceCatalog.title}
                description={messages.practiceCatalog.description}
                actions={
                    <a className="button-secondary" href="/playground">
                        <Icon name="terminal" size={18} />
                        {messages.home.openPlayground}
                    </a>
                }
            />
            <div className="catalog-filters">
                <div>
                    <label htmlFor="practice-language">{messages.practiceCatalog.language}</label>
                    <select
                        id="practice-language"
                        value={language}
                        onChange={event => setLanguage(event.target.value as ExerciseLanguage | 'all')}
                    >
                        <option value="all">{messages.practiceCatalog.allLanguages}</option>
                        {availableLanguages.map(item => (
                            <option key={item} value={item}>
                                {languageLabels[item]}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="practice-difficulty">{messages.practiceCatalog.difficulty}</label>
                    <select
                        id="practice-difficulty"
                        value={difficulty}
                        onChange={event => setDifficulty(event.target.value as ExerciseDifficulty | 'all')}
                    >
                        <option value="all">{messages.practiceCatalog.anyDifficulty}</option>
                        {Object.entries(messages.practiceCatalog.difficultyLabels).map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
            <p className="catalog-count" role="status">
                {messages.practiceCatalog.found(filteredExercises.length)}
            </p>
            {filteredExercises.length ? (
                <ul className="catalog-list">
                    {filteredExercises.map(exercise => (
                        <li className="card card-link" key={exercise.id}>
                            <div className="card-top">
                                <span className="icon-tile">
                                    <Icon name="code" size={22} />
                                </span>
                                <span className={'badge badge-' + exercise.difficulty}>
                                    {messages.practiceCatalog.difficultyLabels[exercise.difficulty]}
                                </span>
                                <span className="badge">{languageLabels[exercise.language]}</span>
                            </div>
                            <h2>{exercise.title}</h2>
                            <a className="card-more" href={exercisePath(exercise)}>
                                {messages.practiceCatalog.openExercise}
                                <Icon name="arrow" size={18} />
                            </a>
                        </li>
                    ))}
                </ul>
            ) : (
                <StateCard icon="search" title={<h2>{messages.practiceCatalog.empty}</h2>}>
                    <Button onClick={resetFilters}>{messages.practiceCatalog.resetFilters}</Button>
                </StateCard>
            )}
        </Page>
    );
}
