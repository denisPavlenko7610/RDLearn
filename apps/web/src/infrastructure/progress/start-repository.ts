import type {ProgressDatabase} from './database';

export const startKey = 'start';

export const startExperiences = ['new', 'returning', 'other-language'] as const;
export const sessionLengths = [10, 20, 30] as const;

export interface StartAnswers {
    /** The language the learner knows best: an ID from `learning/languages.ts`, `none` for a newcomer or `other`. */
    language?: string;
    /** Known frameworks and platforms: IDs from `learning/technologies.ts`. An empty list is an answer too. */
    technologies?: string[];
    experience?: (typeof startExperiences)[number];
    minutes?: (typeof sessionLengths)[number];
    /** The introduction was finished or skipped, so the home page no longer leads to it. */
    done?: boolean;
    /** Time of the last answer; answers saved before the cloud copy had them lack it. */
    updatedAt?: number;
}

/** Newer answers win one by one: skipping the introduction on a new device must not erase the known language. */
export function mergeStartAnswers(first: StartAnswers, second: StartAnswers): StartAnswers {
    return (second.updatedAt ?? 0) > (first.updatedAt ?? 0) ? {...first, ...second} : {...second, ...first};
}

/** Answers of the `/start` introduction. The only record of `settings` that goes to the cloud copy. */
export class StartRepository {
    private readonly database: ProgressDatabase;

    constructor(database: ProgressDatabase) {
        this.database = database;
    }

    async read(): Promise<StartAnswers> {
        const value = (await this.database.settings.get(startKey))?.value;
        return typeof value === 'object' && value !== null ? value : {};
    }

    async save(answers: Omit<StartAnswers, 'updatedAt'>): Promise<void> {
        await this.database.transaction('rw', this.database.settings, async () => {
            await this.database.settings.put({
                key: startKey,
                value: {...(await this.read()), ...answers, updatedAt: Date.now()},
            });
        });
    }
}
