import type {ExerciseLanguage, PreviewExerciseLink} from '../../learning/content/preview-content';
import type {ExerciseDifficulty} from '../../infrastructure/progress/completion-repository';

export function filterPracticeExercises(
    exercises: readonly PreviewExerciseLink[],
    language: ExerciseLanguage | 'all',
    difficulty: ExerciseDifficulty | 'all',
): PreviewExerciseLink[] {
    return exercises.filter(
        exercise =>
            (language === 'all' || exercise.language === language) &&
            (difficulty === 'all' || exercise.difficulty === difficulty),
    );
}
