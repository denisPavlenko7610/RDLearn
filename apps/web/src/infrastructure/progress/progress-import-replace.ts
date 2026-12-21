import type {ProgressDatabase, ProgressExport} from './database';

export interface ProgressReplaceResult {
    totalXp: number;
}

export async function replaceProgressImport(
    database: ProgressDatabase,
    imported: ProgressExport,
): Promise<ProgressReplaceResult> {
    const tables = [
        database.lessonProgress,
        database.exerciseProgress,
        database.exerciseAttempts,
        database.drafts,
        database.bookmarks,
        database.settings,
        database.achievementEvents,
        database.metadata,
    ];

    return database.transaction('rw', tables, async () => {
        await Promise.all(tables.map(table => table.clear()));
        await Promise.all([
            database.lessonProgress.bulkPut(imported.records.lessonProgress),
            database.exerciseProgress.bulkPut(imported.records.exerciseProgress),
            database.exerciseAttempts.bulkPut(imported.records.exerciseAttempts),
            database.drafts.bulkPut(imported.records.drafts),
            database.bookmarks.bulkPut(imported.records.bookmarks),
            database.settings.bulkPut(imported.records.settings),
            database.achievementEvents.bulkPut(imported.records.achievementEvents),
            database.metadata.bulkPut(imported.records.metadata),
        ]);

        return {totalXp: imported.records.achievementEvents.reduce((total, event) => total + (event.xp ?? 0), 0)};
    });
}
