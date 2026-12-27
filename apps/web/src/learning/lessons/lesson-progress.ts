import {CompletionRepository} from '../../infrastructure/progress/completion-repository.ts';
import {AchievementRepository, areExercisesComplete} from '../../infrastructure/progress/achievement-repository.ts';
import type {ExerciseAttempt, ProgressDatabase} from '../../infrastructure/progress/database';
import {DraftRepository} from '../../infrastructure/progress/draft-repository.ts';
import {ExerciseProgressRepository} from '../../infrastructure/progress/exercise-progress-repository.ts';
import {LessonProgressRepository} from '../../infrastructure/progress/lesson-progress-repository.ts';
import type {PreviewExercise} from '../content/preview-content';

const lessonXp = 5;
const moduleXp = 50;

/** XP granted by one check; zero for anything already rewarded. */
export interface CheckAward {
    exercise: number;
    lesson: number;
    module: number;
}

/** Must run inside a transaction that covers the awarded tables. */
async function awardOnce(database: ProgressDatabase, type: string, objectId: string, xp: number, occurredAt: number) {
    if (await database.achievementEvents.get([type, objectId])) return 0;
    await database.achievementEvents.add({type, objectId, occurredAt, xp});
    return xp;
}

export async function saveLessonCheck(
    database: ProgressDatabase,
    exercise: PreviewExercise,
    attempt: ExerciseAttempt,
    source: string,
) {
    return database.transaction(
        'rw',
        [
            database.exerciseProgress,
            database.exerciseAttempts,
            database.achievementEvents,
            database.drafts,
            database.lessonProgress,
        ],
        async () => {
            const progress = new ExerciseProgressRepository(database);
            await progress.recordAttempt(attempt);
            const awarded: CheckAward = {exercise: 0, lesson: 0, module: 0};
            if (attempt.status === 'passed') {
                const previousFailedAttempt = (await progress.listAttempts(exercise.id)).some(
                    previous =>
                        previous.requestId !== attempt.requestId &&
                        previous.status !== 'passed' &&
                        previous.recordedAt <= attempt.recordedAt,
                );
                const completion = await new CompletionRepository(database).completeExercise(
                    exercise.id,
                    exercise.revision,
                    exercise.difficulty,
                    attempt.recordedAt,
                );
                awarded.exercise = completion.awardedXp;
                const {lesson, module} = exercise;
                const at = attempt.recordedAt;
                if (await areExercisesComplete(database, lesson.exercises)) {
                    await new LessonProgressRepository(database).recordCompleted(lesson.id, lesson.revision, at);
                    awarded.lesson = await awardOnce(database, 'lesson-completed', lesson.id, lessonXp, at);
                }
                if (await areExercisesComplete(database, module.exercises)) {
                    awarded.module = await awardOnce(database, 'module-completed', module.id, moduleXp, at);
                }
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
                awarded,
                latest: attempt,
                xp: (await database.achievementEvents.get(['exercise-completed', exercise.id]))?.xp ?? 0,
                attempts: exerciseProgress?.attempts ?? 0,
                solutionViewed: exerciseProgress?.solutionViewed ?? false,
                hintsViewed: exerciseProgress?.hintsViewed ?? 0,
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
                hintsViewed: exerciseProgress?.hintsViewed ?? 0,
            };
        },
    );
}

export function markExerciseSolutionViewed(database: ProgressDatabase, exercise: PreviewExercise) {
    return new ExerciseProgressRepository(database).markSolutionViewed(exercise.id, exercise.revision);
}

export function markExerciseHintsViewed(database: ProgressDatabase, exercise: PreviewExercise, hintsViewed: number) {
    return new ExerciseProgressRepository(database).markHintsViewed(exercise.id, exercise.revision, hintsViewed);
}
