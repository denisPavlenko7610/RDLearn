import type {ProgressDatabase} from './database';

const key = 'start';

export const startExperiences = ['new', 'returning', 'other-language'] as const;
export const sessionLengths = [10, 20, 30] as const;

export interface StartAnswers {
    experience?: (typeof startExperiences)[number];
    minutes?: (typeof sessionLengths)[number];
    /** The introduction was finished or skipped, so the home page no longer leads to it. */
    done?: boolean;
}

/** Answers of the `/start` introduction. They stay on this device: `settings` does not go to the cloud. */
export class StartRepository {
    private readonly database: ProgressDatabase;

    constructor(database: ProgressDatabase) {
        this.database = database;
    }

    async read(): Promise<StartAnswers> {
        const value = (await this.database.settings.get(key))?.value;
        return typeof value === 'object' && value !== null ? value : {};
    }

    async save(answers: StartAnswers): Promise<void> {
        await this.database.transaction('rw', this.database.settings, async () => {
            await this.database.settings.put({key, value: {...(await this.read()), ...answers}});
        });
    }
}
