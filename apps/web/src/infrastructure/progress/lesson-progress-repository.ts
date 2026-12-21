import type {LessonProgress, ProgressDatabase} from './database';

export class LessonProgressRepository {
    private readonly database: ProgressDatabase;

    constructor(database: ProgressDatabase) {
        this.database = database;
    }

    get(lessonId: string): Promise<LessonProgress | undefined> {
        return this.database.lessonProgress.get(lessonId);
    }

    recordOpened(lessonId: string, contentRevision: number, openedAt = Date.now()): Promise<LessonProgress> {
        return this.record(lessonId, contentRevision, openedAt, 'opened');
    }

    recordCompleted(lessonId: string, contentRevision: number, completedAt = Date.now()): Promise<LessonProgress> {
        return this.record(lessonId, contentRevision, completedAt, 'completed');
    }

    private record(
        lessonId: string,
        contentRevision: number,
        timestamp: number,
        event: 'opened' | 'completed',
    ): Promise<LessonProgress> {
        const {lessonProgress} = this.database;
        return this.database.transaction('rw', lessonProgress, async () => {
            const progress = (await lessonProgress.get(lessonId)) ?? {
                lessonId,
                contentRevision,
                lastOpenedAt: timestamp,
            };
            progress.contentRevision = Math.max(progress.contentRevision, contentRevision);

            if (event === 'opened') {
                progress.lastOpenedAt = Math.max(progress.lastOpenedAt, timestamp);
            } else {
                progress.completedAt ??= timestamp;
            }

            await lessonProgress.put(progress);
            return progress;
        });
    }
}
