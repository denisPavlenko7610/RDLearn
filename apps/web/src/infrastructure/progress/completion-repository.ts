import type {ExerciseProgress, ProgressDatabase} from './database';

export type ExerciseDifficulty = 'easy' | 'medium' | 'hard';

export interface ExerciseCompletionResult {
    newlyCompleted: boolean;
    awardedXp: number;
}

const exerciseXp: Record<ExerciseDifficulty, number> = {easy: 10, medium: 20, hard: 40};
export const EXERCISE_COMPLETION_EVENT_TYPE = 'exercise-completed';

export class CompletionRepository {
    private readonly database: ProgressDatabase;

    constructor(database: ProgressDatabase) {
        this.database = database;
    }

    async completeExercise(
        exerciseId: string,
        contentRevision: number,
        difficulty: ExerciseDifficulty,
        completedAt = Date.now(),
    ): Promise<ExerciseCompletionResult> {
        const xp = exerciseXp[difficulty];
        if (xp === undefined) throw new RangeError('Unsupported exercise difficulty.');

        const {exerciseProgress, achievementEvents} = this.database;
        return this.database.transaction('rw', exerciseProgress, achievementEvents, async () => {
            const progress: ExerciseProgress | undefined = await exerciseProgress.get(exerciseId);
            const eventKey: [string, string] = [EXERCISE_COMPLETION_EVENT_TYPE, exerciseId];
            const eventAlreadyAwarded = await achievementEvents.get(eventKey);
            if (progress?.completedAt !== undefined || eventAlreadyAwarded) {
                const previousCompletedRevision = progress?.completedRevision ?? progress?.contentRevision;
                if (
                    progress?.completedAt !== undefined &&
                    progress.completionSource !== 'manual' &&
                    previousCompletedRevision !== undefined &&
                    contentRevision > previousCompletedRevision
                ) {
                    progress.contentRevision = Math.max(progress.contentRevision, contentRevision);
                    progress.completedRevision = contentRevision;
                    await exerciseProgress.put(progress);
                }
                return {newlyCompleted: false, awardedXp: 0};
            }

            const updatedProgress: ExerciseProgress = progress ?? {
                exerciseId,
                contentRevision,
                attempts: 0,
                solutionViewed: false,
            };
            updatedProgress.contentRevision = Math.max(updatedProgress.contentRevision, contentRevision);
            updatedProgress.completedAt = completedAt;
            updatedProgress.completedRevision = contentRevision;
            updatedProgress.completionSource = 'checked';

            await achievementEvents.add({
                type: EXERCISE_COMPLETION_EVENT_TYPE,
                objectId: exerciseId,
                occurredAt: completedAt,
                xp,
            });
            await exerciseProgress.put(updatedProgress);
            return {newlyCompleted: true, awardedXp: xp};
        });
    }
}
