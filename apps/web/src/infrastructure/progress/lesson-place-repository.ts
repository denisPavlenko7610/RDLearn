import type {ProgressDatabase} from './database';

const keyPrefix = 'lesson-place:';

/**
 * Remembers the furthest opened step of a lesson.
 * It lives in `settings`, not in `lessonProgress`: that table goes to the cloud, where older clients reject new fields.
 */
export class LessonPlaceRepository {
    private readonly database: ProgressDatabase;

    constructor(database: ProgressDatabase) {
        this.database = database;
    }

    async get(lessonId: string): Promise<string | undefined> {
        const value = (await this.database.settings.get(keyPrefix + lessonId))?.value;
        return typeof value === 'string' ? value : undefined;
    }

    async save(lessonId: string, stepId: string): Promise<void> {
        await this.database.settings.put({key: keyPrefix + lessonId, value: stepId});
    }

    async clear(): Promise<void> {
        await this.database.settings.where('key').startsWith(keyPrefix).delete();
    }
}
