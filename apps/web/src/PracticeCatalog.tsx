import {useState} from 'react';
import {Button} from './components/ui';
import {messages} from './locales/index.ts';
import type {ExerciseDifficulty} from './infrastructure/progress/completion-repository';
import {exercisePath, type ExerciseLanguage, type PreviewExerciseLink} from './learning/preview-content';
import {filterPracticeExercises} from './learning/practice-catalog-filter';
import './course-catalog.css';
import './practice-catalog.css';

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
        <main className="course-catalog practice-catalog">
            <nav aria-label={messages.courseCatalog.navigation}>
                <a href="/">{messages.app.home}</a>
            </nav>
            <h1>{messages.practiceCatalog.title}</h1>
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
            <p role="status">{messages.practiceCatalog.found(filteredExercises.length)}</p>
            {filteredExercises.length ? (
                <ul className="catalog-list">
                    {filteredExercises.map(exercise => (
                        <li className="panel catalog-card" key={exercise.id}>
                            <p className="practice-catalog-meta">
                                <span>{languageLabels[exercise.language]}</span>
                                <span>{messages.practiceCatalog.difficultyLabels[exercise.difficulty]}</span>
                            </p>
                            <h2>{exercise.title}</h2>
                            <a href={exercisePath(exercise)}>{messages.practiceCatalog.openExercise}</a>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="panel catalog-card">
                    <h2>{messages.practiceCatalog.empty}</h2>
                    <Button onClick={resetFilters}>{messages.practiceCatalog.resetFilters}</Button>
                </div>
            )}
        </main>
    );
}
