import {createContext, useContext, useState, type ReactNode} from 'react';
import {AchievementAnnouncements} from './AchievementAnnouncements';
import {ProgressDatabase} from './database';
import {progressQuotaExceededMessage} from './storage-error';

const ProgressContext = createContext<ProgressDatabase | null>(null);

export function ProgressProvider({database, children}: {database: ProgressDatabase; children: ReactNode}) {
    const [storageWarning, setStorageWarning] = useState(false);

    return (
        <ProgressContext.Provider value={database}>
            <AchievementAnnouncements database={database} onStorageWarning={setStorageWarning} />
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
