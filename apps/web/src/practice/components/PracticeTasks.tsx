import {useEffect, useState} from 'react';
import {messages} from '../../locales/index.ts';
import {
    exercisePath,
    type ExerciseLanguage,
    type PracticeManifest,
    type PreviewExerciseLink,
} from '../../learning/content/preview-content';
import type {ExerciseDifficulty} from '../../infrastructure/progress/completion-repository';
import {filterPracticeExercises} from '../pages/practice-catalog-filter';
import '../../learning/catalog/course-catalog.css';

const text = messages.practiceCatalog;
const languageLabels: Record<ExerciseLanguage, string> = {
    csharp: 'C#',
    python: 'Python',
    javascript: 'JavaScript',
    typescript: 'TypeScript',
};

/** Every checked exercise without its lesson, folded under the free editor. */
export function PracticeTasks() {
    const [exercises, setExercises] = useState<PreviewExerciseLink[]>();
    const [failed, setFailed] = useState(false);
    const [language, setLanguage] = useState<ExerciseLanguage | 'all'>('all');
    const [difficulty, setDifficulty] = useState<ExerciseDifficulty | 'all'>('all');

    useEffect(() => {
        let active = true;
        void fetch('/api/v1/exercises')
            .then(async response => {
                if (!response.ok) throw new Error('Exercise list request failed.');
                const manifest = (await response.json()) as PracticeManifest;
                if (active) setExercises(manifest.exercises);
            })
            .catch(() => {
                if (active) setFailed(true);
            });
        return () => {
            active = false;
        };
    }, []);

    if (failed) return <p role="alert">{text.loadError}</p>;
    if (!exercises) return null;
    const languages = [...new Set(exercises.map(exercise => exercise.language))];
    const found = filterPracticeExercises(exercises, language, difficulty);
    return (
        <details className="card practice-tasks">
            <summary>{text.title(exercises.length)}</summary>
            <div className="catalog-filters">
                <label>
                    {text.language}
                    <select
                        value={language}
                        onChange={event => setLanguage(event.target.value as ExerciseLanguage | 'all')}
                    >
                        <option value="all">{text.allLanguages}</option>
                        {languages.map(item => (
                            <option key={item} value={item}>
                                {languageLabels[item]}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    {text.difficulty}
                    <select
                        value={difficulty}
                        onChange={event => setDifficulty(event.target.value as ExerciseDifficulty | 'all')}
                    >
                        <option value="all">{text.anyDifficulty}</option>
                        {Object.entries(text.difficultyLabels).map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
            <p role="status">{text.found(found.length)}</p>
            <ul>
                {found.map(exercise => (
                    <li key={exercise.id}>
                        <a href={exercisePath(exercise)}>{exercise.title}</a>
                        <span>
                            {languageLabels[exercise.language]} · {text.difficultyLabels[exercise.difficulty]}
                        </span>
                    </li>
                ))}
            </ul>
        </details>
    );
}
