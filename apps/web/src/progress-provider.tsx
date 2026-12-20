import {createContext, useContext, type ReactNode} from 'react';
import {ProgressDatabase} from './infrastructure/progress/database';

const ProgressContext = createContext<ProgressDatabase | null>(null);

export function ProgressProvider({database, children}: {database: ProgressDatabase; children: ReactNode}) {
    return <ProgressContext.Provider value={database}>{children}</ProgressContext.Provider>;
}

export function useProgressDatabase() {
    const database = useContext(ProgressContext);
    if (!database) throw new Error('ProgressProvider is missing.');
    return database;
}
