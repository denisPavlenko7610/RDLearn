import {createContext, useContext, useEffect, useState, type ReactNode} from 'react';
import {AchievementRepository} from './infrastructure/progress/achievement-repository';
import {ProgressDatabase} from './infrastructure/progress/database';
import {isQuotaExceededError, progressQuotaExceededMessage} from './infrastructure/progress/storage-error';

const ProgressContext = createContext<ProgressDatabase | null>(null);

export function ProgressProvider({database, children}: {database: ProgressDatabase; children: ReactNode}) {
    const [storageWarning, setStorageWarning] = useState(false);

    useEffect(() => {
        let active = true;
        void new AchievementRepository(database).recordFirstLaunch().catch(error => {
            if (isQuotaExceededError(error)) {
                if (active) setStorageWarning(true);
            } else {
                console.error(error);
            }
        });
        return () => {
            active = false;
        };
    }, [database]);

    return (
        <ProgressContext.Provider value={database}>
            {storageWarning && <p role="alert">{progressQuotaExceededMessage}</p>}
            {children}
        </ProgressContext.Provider>
    );
}

export function useProgressDatabase() {
    const database = useContext(ProgressContext);
    if (!database) throw new Error('ProgressProvider is missing.');
    return database;
}
