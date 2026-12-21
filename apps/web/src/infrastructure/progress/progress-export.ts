import type {ProgressDatabase, ProgressExport} from './database';

export async function createProgressExport(
    database: ProgressDatabase,
    exportedAt = new Date().toISOString(),
): Promise<ProgressExport> {
    const records = await database.transaction(
        'r',
        [
            database.lessonProgress,
            database.exerciseProgress,
            database.exerciseAttempts,
            database.drafts,
            database.bookmarks,
            database.settings,
            database.achievementEvents,
            database.metadata,
        ],
        () =>
            Promise.all([
                database.lessonProgress.toArray(),
                database.exerciseProgress.toArray(),
                database.exerciseAttempts.toArray(),
                database.drafts.toArray(),
                database.bookmarks.toArray(),
                database.settings.toArray(),
                database.achievementEvents.toArray(),
                database.metadata.toArray(),
            ]).then(
                ([
                    lessonProgress,
                    exerciseProgress,
                    exerciseAttempts,
                    drafts,
                    bookmarks,
                    settings,
                    achievementEvents,
                    metadata,
                ]) => ({
                    lessonProgress,
                    exerciseProgress,
                    exerciseAttempts,
                    drafts,
                    bookmarks,
                    settings,
                    achievementEvents,
                    metadata,
                }),
            ),
    );

    return {
        schemaVersion: 1,
        exportedAt,
        records,
    };
}
