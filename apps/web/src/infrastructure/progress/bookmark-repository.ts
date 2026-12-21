import type {Bookmark, BookmarkTargetType, ProgressDatabase} from './database';

export class BookmarkRepository {
    private readonly database: ProgressDatabase;

    constructor(database: ProgressDatabase) {
        this.database = database;
    }

    async isBookmarked(targetType: BookmarkTargetType, targetId: string): Promise<boolean> {
        return Boolean(await this.database.bookmarks.get([targetType, targetId]));
    }

    toggle(targetType: BookmarkTargetType, targetId: string, createdAt = Date.now()): Promise<boolean> {
        const {bookmarks} = this.database;
        const key: [BookmarkTargetType, string] = [targetType, targetId];
        return this.database.transaction('rw', bookmarks, async () => {
            if (await bookmarks.get(key)) {
                await bookmarks.delete(key);
                return false;
            }

            const bookmark: Bookmark = {targetType, targetId, createdAt};
            await bookmarks.add(bookmark);
            return true;
        });
    }
}
