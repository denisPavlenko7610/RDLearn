import {liveQuery} from 'dexie';
import {useEffect, useState} from 'react';
import {useProgressDatabase} from '../../infrastructure/progress/progress-provider';

/** Lessons finished in this browser; `completed` is undefined until they are read. */
export function useCompletedLessons(): {completed?: ReadonlySet<string>; failed: boolean} {
    const database = useProgressDatabase();
    const [state, setState] = useState<{completed?: ReadonlySet<string>; failed: boolean}>({failed: false});

    useEffect(() => {
        const subscription = liveQuery(async () => {
            const records = await database.lessonProgress.toArray();
            return new Set(records.filter(record => record.completedAt !== undefined).map(record => record.lessonId));
        }).subscribe({
            next: completed => setState({completed, failed: false}),
            error: () => setState({failed: true}),
        });
        return () => subscription.unsubscribe();
    }, [database]);

    return state;
}
