import type {ProgressDatabase} from './database';
import {messages} from '../../locales/index.ts';

export const progressResetConfirmation = messages.storage.resetConfirmation;

export async function resetProgress(
    database: ProgressDatabase,
    confirmReset: (message: string) => boolean,
): Promise<boolean> {
    if (!confirmReset(progressResetConfirmation)) return false;

    const tables = [
        database.lessonProgress,
        database.exerciseProgress,
        database.exerciseAttempts,
        database.drafts,
        database.bookmarks,
        database.settings,
        database.achievementEvents,
        database.metadata,
        database.questionReviews,
        database.moduleChecks,
    ];

    await database.transaction('rw', tables, async () => {
        await Promise.all(tables.map(table => table.clear()));
    });

    return true;
}
