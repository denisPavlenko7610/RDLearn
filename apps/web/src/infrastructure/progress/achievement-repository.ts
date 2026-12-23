import type {AchievementEvent, ProgressDatabase} from './database';

const exerciseCompletionEventType = 'exercise-completed';

export const achievementIds = [
    'first-launch',
    'first-solution',
    'ten-solutions',
    'first-module',
    'solution-after-error',
] as const;

export type AchievementId = (typeof achievementIds)[number];

export interface AchievementModule {
    id: string;
    exercises: readonly {id: string; revision: number}[];
}

/** True when every listed exercise passed an automatic check at its current revision. */
export async function areExercisesComplete(
    database: ProgressDatabase,
    exercises: AchievementModule['exercises'],
): Promise<boolean> {
    if (exercises.length === 0) return false;
    const records = await database.exerciseProgress.bulkGet(exercises.map(exercise => exercise.id));
    return exercises.every((exercise, index) => {
        const progress = records[index];
        const completedRevision = progress?.completedRevision ?? progress?.contentRevision;
        return (
            progress?.completionSource === 'checked' &&
            progress.completedAt !== undefined &&
            completedRevision === exercise.revision
        );
    });
}

export class AchievementRepository {
    private readonly database: ProgressDatabase;

    constructor(database: ProgressDatabase) {
        this.database = database;
    }

    recordFirstLaunch(occurredAt = Date.now()): Promise<AchievementId[]> {
        return this.database.transaction('rw', this.database.achievementEvents, async () => {
            return (await this.award('first-launch', occurredAt)) ? ['first-launch'] : [];
        });
    }

    recordSuccessfulCheck(
        exerciseId: string,
        previousFailedAttempt: boolean,
        module: AchievementModule,
        occurredAt = Date.now(),
    ): Promise<AchievementId[]> {
        return this.database.transaction(
            'rw',
            [this.database.exerciseProgress, this.database.achievementEvents],
            async () => {
                const events = this.database.achievementEvents;
                if (!(await events.get([exerciseCompletionEventType, exerciseId]))) return [];

                const completionEvents = (await events.toArray()).filter(
                    event => event.type === exerciseCompletionEventType,
                );
                const eligible: AchievementId[] = [];
                if (completionEvents.length > 0) eligible.push('first-solution');
                if (completionEvents.length >= 10) eligible.push('ten-solutions');
                if (previousFailedAttempt) eligible.push('solution-after-error');
                if (await areExercisesComplete(this.database, module.exercises)) eligible.push('first-module');

                const earned: AchievementId[] = [];
                for (const id of eligible) {
                    if (await this.award(id, occurredAt)) earned.push(id);
                }
                return earned;
            },
        );
    }

    async listEarned(): Promise<(AchievementEvent & {id: AchievementId})[]> {
        const events = await this.database.achievementEvents.toArray();
        return events
            .filter((event): event is AchievementEvent & {id: AchievementId} => {
                return event.type === 'achievement-earned' && achievementIds.includes(event.objectId as AchievementId);
            })
            .map(event => ({...event, id: event.objectId as AchievementId}))
            .sort((left, right) => left.occurredAt - right.occurredAt || left.id.localeCompare(right.id));
    }

    private async award(id: AchievementId, occurredAt: number): Promise<boolean> {
        const events = this.database.achievementEvents;
        const eventKey: [string, string] = ['achievement-earned', id];
        if (await events.get(eventKey)) return false;
        await events.add({type: eventKey[0], objectId: eventKey[1], occurredAt});
        return true;
    }
}
