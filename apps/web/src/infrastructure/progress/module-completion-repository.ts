import type {ProgressDatabase} from './database';

const nextTraineeMessageKey = 'module-completion.next-trainee-message';
const maximumMessageLength = 200;

export class ModuleCompletionRepository {
    private readonly database: ProgressDatabase;

    constructor(database: ProgressDatabase) {
        this.database = database;
    }

    async readNextTraineeMessage(): Promise<string> {
        const value = (await this.database.settings.get(nextTraineeMessageKey))?.value;
        return typeof value === 'string' ? value.slice(0, maximumMessageLength) : '';
    }

    saveNextTraineeMessage(message: string): Promise<void> {
        return this.database.settings
            .put({
                key: nextTraineeMessageKey,
                value: message.slice(0, maximumMessageLength),
            })
            .then(() => undefined);
    }
}
