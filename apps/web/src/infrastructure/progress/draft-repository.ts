import type {Draft, ProgressDatabase} from './database';

export class DraftRepository {
    private readonly database: ProgressDatabase;

    constructor(database: ProgressDatabase) {
        this.database = database;
    }

    get(exerciseId: string): Promise<Draft | undefined> {
        return this.database.drafts.get(exerciseId);
    }

    async save(exerciseId: string, contentRevision: number, source: string, updatedAt = Date.now()): Promise<Draft> {
        const draft = {exerciseId, contentRevision, source, updatedAt};
        await this.database.drafts.put(draft);
        return draft;
    }

    delete(exerciseId: string): Promise<void> {
        return this.database.drafts.delete(exerciseId);
    }
}
