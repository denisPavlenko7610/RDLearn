import {createContext, useContext, useEffect, useSyncExternalStore, type ReactNode} from 'react';
import type {AccountState, CloudAccount} from './infrastructure/cloud/cloud-account';

const CloudAccountContext = createContext<CloudAccount | null>(null);

export function CloudAccountProvider({account, children}: {account: CloudAccount; children: ReactNode}) {
    useEffect(() => account.start(), [account]);
    return <CloudAccountContext.Provider value={account}>{children}</CloudAccountContext.Provider>;
}

const subscribeToNothing = () => () => undefined;

export function useCloudAccount(): {account: CloudAccount; state: AccountState} | null {
    const account = useContext(CloudAccountContext);
    const state = useSyncExternalStore(account?.subscribe ?? subscribeToNothing, () => account?.getState() ?? null);
    return account && state && {account, state};
}

/** Changes when progress from another device has arrived, so pages read the database again. */
export function useProgressRevision(): number {
    return useCloudAccount()?.state.localRevision ?? 0;
}
