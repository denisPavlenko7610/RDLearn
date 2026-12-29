import {liveQuery} from 'dexie';
import {useEffect, useState} from 'react';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';
import {StartRepository, type StartAnswers} from '../../infrastructure/progress/start-repository';

/** The answers of `/start`; undefined while they are loading or when the storage is unavailable. */
export function useStartAnswers(): StartAnswers | undefined {
    const database = useProgressDatabase();
    const [answers, setAnswers] = useState<StartAnswers>();
    useEffect(() => {
        const subscription = liveQuery(() => new StartRepository(database).read()).subscribe({
            next: setAnswers,
            error: () => setAnswers(undefined),
        });
        return () => subscription.unsubscribe();
    }, [database]);
    return answers;
}
