import {CompletionRepository} from '../infrastructure/progress/completion-repository';
import {AchievementRepository} from '../infrastructure/progress/achievement-repository';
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
                const previousFailedAttempt = (await progress.listAttempts(exercise.id)).some(
                    previous =>
                        previous.requestId !== attempt.requestId &&
                        previous.status !== 'passed' &&
                        previous.recordedAt <= attempt.recordedAt,
                );
                await new CompletionRepository(database).completeExercise(
                    exercise.id,
                    exercise.revision,
                    exercise.difficulty,
                    attempt.recordedAt,
                );
                await new AchievementRepository(database).recordSuccessfulCheck(
                    exercise.id,
                    previousFailedAttempt,
                    exercise.module,
                    attempt.recordedAt,
                );
            }
            await new DraftRepository(database).save(exercise.id, exercise.revision, source, attempt.recordedAt);
            const exerciseProgress = await progress.get(exercise.id);
            return {
                latest: attempt,
                xp: (await database.achievementEvents.get(['exercise-completed', exercise.id]))?.xp ?? 0,
                attempts: exerciseProgress?.attempts ?? 0,
                solutionViewed: exerciseProgress?.solutionViewed ?? false,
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
            const exerciseProgress = await progress.get(exercise.id);
            return {
                latest: (await progress.listAttempts(exercise.id)).at(-1),
                xp: (await database.achievementEvents.get(['exercise-completed', exercise.id]))?.xp ?? 0,
                attempts: exerciseProgress?.attempts ?? 0,
                solutionViewed: exerciseProgress?.solutionViewed ?? false,
            };
        },
    );
}

export function markExerciseSolutionViewed(database: ProgressDatabase, exercise: PreviewExercise) {
    return new ExerciseProgressRepository(database).markSolutionViewed(exercise.id, exercise.revision);
}
