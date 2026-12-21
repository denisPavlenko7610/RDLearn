import {CompletionRepository} from '../infrastructure/progress/completion-repository';
import type {ExerciseAttempt, ProgressDatabase} from '../infrastructure/progress/database';
import {DraftRepository} from '../infrastructure/progress/draft-repository';
import {ExerciseProgressRepository} from '../infrastructure/progress/exercise-progress-repository';
import type {PreviewExercise} from './preview-content';

export async function saveLessonCheck(
    database: ProgressDatabase,
    exercise: PreviewExercise,
    attempt: ExerciseAttempt,
    source: string,
) {
    return database.transaction(
        'rw',
        [database.exerciseProgress, database.exerciseAttempts, database.achievementEvents, database.drafts],
        async () => {
            const progress = new ExerciseProgressRepository(database);
            await progress.recordAttempt(attempt);
            if (attempt.status === 'passed') {
                await new CompletionRepository(database).completeExercise(
                    exercise.id, exercise.revision, exercise.difficulty, attempt.recordedAt,
                );
            }
            await new DraftRepository(database).save(exercise.id, exercise.revision, source, attempt.recordedAt);
            return {
                latest: attempt,
                xp: (await database.achievementEvents.get(['exercise-completed', exercise.id]))?.xp ?? 0,
                attempts: (await progress.get(exercise.id))?.attempts ?? 0,
            };
        },
    );
}

export async function loadLessonCheck(database: ProgressDatabase, exercise: PreviewExercise) {
    return database.transaction(
        'r',
        [database.exerciseProgress, database.exerciseAttempts, database.achievementEvents],
        async () => {
            const progress = new ExerciseProgressRepository(database);
            return {
                latest: (await progress.listAttempts(exercise.id)).at(-1),
                xp: (await database.achievementEvents.get(['exercise-completed', exercise.id]))?.xp ?? 0,
                attempts: (await progress.get(exercise.id))?.attempts ?? 0,
            };
        },
    );
}
