import type {ProgressDatabase} from '../progress/database';
import {startKey} from '../progress/start-repository.ts';
import {CloudError, type CloudErrorKind, type ProgressCloud} from './progress-cloud.ts';
import {cloudTables} from './progress-snapshot.ts';
import {belongsToAnotherAccount, forgetSyncState, syncProgress} from './progress-sync.ts';

export interface CloudUser {
    uid: string;
    name: string;
    /** The Google account behind the user; unlike `uid` it survives the deletion of the user. */
    googleId?: string;
}

export interface CloudClient {
    currentUser(): Promise<CloudUser | null>;
    signIn(): Promise<CloudUser>;
    signOut(): Promise<void>;
    progress(uid: string): ProgressCloud;
    /** Asks to sign in again when the account could not be deleted otherwise. */
    confirmRecentSignIn(): Promise<void>;
    deleteUser(): Promise<void>;
}

export type AccountErrorKind = CloudErrorKind | 'popup-blocked' | 'sign-in';

export interface AccountState {
    status: 'signed-out' | 'signing-in' | 'syncing' | 'idle' | 'other-account' | 'deleting';
    name: string | null;
    savedAt: number | null;
    /** This device has changes the cloud has not received yet. */
    dirty: boolean;
    error: AccountErrorKind | null;
    /** Grows when records from the cloud changed this device. */
    localRevision: number;
}

/** Remembered between pages, so signed-out visitors never download Firebase. */
interface SavedAccount {
    retryAfter?: number;
    uid: string;
    name: string;
    savedAt: number | null;
    dirty: boolean;
}

type AccountStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const storageKey = 'rdlearn.cloud-account';
const defaultDelays = {
    /** Collects the changes made together. A finished exercise is saved after this delay. */
    save: 3_000,
    /** Other changes are saved at most once a minute, which keeps the free quota sufficient. */
    interval: 60_000,
    /** The free quota returns once a day, so frequent attempts would not help. */
    quotaRetry: 15 * 60_000,
};
/** These failures pass by themselves; the others need the learner or a new version of the site. */
const temporaryErrors: readonly AccountErrorKind[] = ['conflict', 'offline', 'quota', 'unknown'];
const refreshIntervalMs = 5 * 60_000;

function readSaved(storage: AccountStorage | undefined): SavedAccount | null {
    try {
        const value = JSON.parse(storage?.getItem(storageKey) ?? 'null') as SavedAccount | null;
        return typeof value?.uid === 'string' && typeof value.name === 'string' ? value : null;
    } catch {
        return null;
    }
}

function signInErrorKind(error: unknown): AccountErrorKind | null {
    const code = error instanceof Error && 'code' in error ? String(error.code) : '';
    // Closing the Google window is a decision, not a failure.
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return null;
    if (code === 'auth/popup-blocked') return 'popup-blocked';
    if (code === 'auth/network-request-failed') return 'offline';
    return 'sign-in';
}

/** Two tabs must not merge into the same database at once. */
function withLock<T>(action: () => Promise<T>): Promise<T> {
    if (typeof navigator === 'undefined' || !navigator.locks) return action();
    return navigator.locks.request('rdlearn-cloud-sync', action) as Promise<T>;
}

export class CloudAccount {
    private readonly database: ProgressDatabase;
    private readonly loadClient: () => Promise<CloudClient>;
    private readonly storage: AccountStorage | undefined;
    private readonly listeners = new Set<() => void>();
    private client: Promise<CloudClient> | undefined;
    private saved: SavedAccount | null;
    private state: AccountState;
    private timer: ReturnType<typeof setTimeout> | undefined;
    private lastAttemptAt = 0;
    private running = false;
    /** Something was finished since the last save. */
    private urgent = false;
    private readonly delays: typeof defaultDelays;

    constructor(
        database: ProgressDatabase,
        loadClient: () => Promise<CloudClient>,
        storage?: AccountStorage,
        delays = defaultDelays,
    ) {
        this.delays = delays;
        this.database = database;
        this.loadClient = loadClient;
        this.storage = storage;
        this.saved = readSaved(storage);
        this.state = {
            status: this.saved ? 'idle' : 'signed-out',
            name: this.saved?.name ?? null,
            savedAt: this.saved?.savedAt ?? null,
            dirty: this.saved?.dirty ?? false,
            error: null,
            localRevision: 0,
        };
    }

    getState = (): AccountState => this.state;

    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };

    /** Follows changes of the local database until the returned function is called. */
    start(): () => void {
        const markDirty = () => this.markDirty();
        const markFinished = () => this.markFinished();
        const tables = cloudTables(this.database);
        for (const table of tables) {
            table.hook('creating', markDirty);
            table.hook('updating', markDirty);
            table.hook('deleting', markDirty);
        }
        const markAnswersCreated = (key: string) => {
            if (key === startKey) this.markDirty();
        };
        const markAnswersUpdated = (_change: unknown, key: string) => markAnswersCreated(key);
        const {settings} = this.database;
        settings.hook('creating', markAnswersCreated);
        settings.hook('updating', markAnswersUpdated);
        // Every finished exercise, lesson and module adds an achievement event.
        this.database.achievementEvents.hook('creating', markFinished);
        const saveNow = () => {
            if (this.state.dirty) void this.sync();
        };
        const saveBeforeLeaving = () => {
            if (document.visibilityState === 'hidden') saveNow();
        };
        if (typeof window !== 'undefined') {
            window.addEventListener('online', saveNow);
            document.addEventListener('visibilitychange', saveBeforeLeaving);
        }
        if (this.saved && (this.saved.dirty || Date.now() - (this.saved.savedAt ?? 0) > refreshIntervalMs)) {
            void this.sync();
        }

        return () => {
            for (const table of tables) {
                table.hook('creating').unsubscribe(markDirty);
                table.hook('updating').unsubscribe(markDirty);
                table.hook('deleting').unsubscribe(markDirty);
            }
            settings.hook('creating').unsubscribe(markAnswersCreated);
            settings.hook('updating').unsubscribe(markAnswersUpdated);
            this.database.achievementEvents.hook('creating').unsubscribe(markFinished);
            if (typeof window !== 'undefined') {
                window.removeEventListener('online', saveNow);
                document.removeEventListener('visibilitychange', saveBeforeLeaving);
            }
            clearTimeout(this.timer);
            this.timer = undefined;
        };
    }

    /** Loads Firebase ahead of the click: browsers block a window opened too long after it. */
    prepare = (): void => {
        void this.getClient().catch(() => undefined);
    };

    signIn = async (): Promise<void> => {
        if (this.state.status !== 'signed-out') return;
        this.update({status: 'signing-in', error: null});
        try {
            const user = await (await this.getClient()).signIn();
            this.remember({uid: user.uid, name: user.name, savedAt: null, dirty: true});
            this.update({status: 'idle', name: user.name, savedAt: null, dirty: true});
        } catch (error) {
            this.update({status: 'signed-out', error: signInErrorKind(error)});
            return;
        }
        await this.sync();
    };

    /** Local progress stays on the device. */
    signOut = async (): Promise<void> => {
        try {
            await (await this.getClient()).signOut();
            this.forget();
        } catch {
            this.update({error: 'unknown'});
        }
    };

    /** Answers the question asked when the device holds the progress of another account. */
    resolveOtherAccount = async (choice: 'merge' | 'discard'): Promise<void> => {
        if (this.state.status !== 'other-account') return;
        if (choice === 'merge') await forgetSyncState(this.database);
        this.update({status: 'idle'});
        await this.sync(choice === 'discard');
    };

    sync = async (discardLocal = false): Promise<void> => {
        if (!this.saved || this.running || this.state.status !== 'idle') return;
        if ((this.saved.retryAfter ?? 0) > Date.now()) {
            this.update({error: 'quota'});
            this.schedule();
            return;
        }
        this.running = true;
        clearTimeout(this.timer);
        this.timer = undefined;
        this.lastAttemptAt = Date.now();
        this.update({status: 'syncing', error: null});
        try {
            const client = await this.getClient();
            const user = await client.currentUser();
            if (!user) {
                this.forget();
                return;
            }
            if (!discardLocal && (await belongsToAnotherAccount(this.database, user.uid, user.googleId))) {
                this.update({status: 'other-account'});
                return;
            }
            const {localChanged} = await withLock(() =>
                syncProgress(this.database, client.progress(user.uid), user.uid, {
                    googleId: user.googleId,
                    discardLocal,
                    onLocalMerged: () => this.setDirty(false),
                }),
            );
            const savedAt = Date.now();
            this.remember({uid: user.uid, name: user.name, savedAt, dirty: this.state.dirty});
            this.update({
                status: 'idle',
                name: user.name,
                savedAt,
                localRevision: this.state.localRevision + (localChanged ? 1 : 0),
            });
        } catch (error) {
            this.urgent = false;
            if (error instanceof CloudError && error.kind === 'quota' && this.saved) {
                this.remember({...this.saved, retryAfter: Date.now() + this.delays.quotaRetry});
            }
            this.setDirty(true);
            this.update({status: 'idle', error: error instanceof CloudError ? error.kind : 'unknown'});
        } finally {
            this.running = false;
        }
        const {dirty, error} = this.state;
        if (dirty && (!error || temporaryErrors.includes(error))) this.schedule();
    };

    /** Removes the cloud copy but keeps the account; used before erasing the local progress. */
    deleteCopy = async (): Promise<void> => {
        if (!this.saved) return;
        const {uid} = this.saved;
        const client = await this.getClient();
        await client.currentUser();
        await withLock(() => client.progress(uid).remove());
    };

    /** Removes the cloud copy and the account. Local progress stays on the device. */
    deleteAccount = async (): Promise<void> => {
        if (!this.saved || this.running) return;
        const previous = this.state.status;
        this.running = true;
        this.update({status: 'deleting', error: null});
        try {
            const client = await this.getClient();
            // Restores the session first; without it the rules reject the deletion.
            if (await client.currentUser()) {
                await client.confirmRecentSignIn();
                await this.deleteCopy();
                await client.deleteUser();
                await forgetSyncState(this.database);
            }
            this.forget();
        } catch (error) {
            this.update({status: previous, error: error instanceof CloudError ? error.kind : signInErrorKind(error)});
        } finally {
            this.running = false;
        }
    };

    private getClient(): Promise<CloudClient> {
        this.client ??= this.loadClient().catch(error => {
            // A failed download may succeed next time.
            this.client = undefined;
            throw new CloudError('offline', {cause: error});
        });
        return this.client;
    }

    private markDirty() {
        if (!this.saved) return;
        this.setDirty(true);
        this.schedule();
    }

    private markFinished() {
        if (!this.saved) return;
        this.urgent = true;
        // A save planned for later must not hold back a finished exercise.
        clearTimeout(this.timer);
        this.timer = undefined;
        this.markDirty();
    }

    private schedule() {
        if (this.timer !== undefined || !this.saved) return;
        const retryIn = (this.saved.retryAfter ?? 0) - Date.now();
        const wait =
            retryIn > 0
                ? retryIn
                : this.urgent
                  ? this.delays.save
                  : Math.max(this.delays.save, this.lastAttemptAt + this.delays.interval - Date.now());
        this.timer = setTimeout(() => {
            this.timer = undefined;
            if (this.state.dirty) void this.sync();
        }, wait);
    }

    private setDirty(dirty: boolean) {
        if (!dirty) this.urgent = false;
        if (!this.saved || this.state.dirty === dirty) return;
        this.remember({...this.saved, dirty});
        this.update({dirty});
    }

    private remember(saved: SavedAccount) {
        this.saved = saved;
        try {
            this.storage?.setItem(storageKey, JSON.stringify(saved));
        } catch {
            // Without localStorage the account works until the page is closed.
        }
    }

    private forget() {
        this.saved = null;
        clearTimeout(this.timer);
        this.timer = undefined;
        try {
            this.storage?.removeItem(storageKey);
        } catch {
            // The session itself is already closed.
        }
        this.update({status: 'signed-out', name: null, savedAt: null, dirty: false, error: null});
    }

    private update(change: Partial<AccountState>) {
        this.state = {...this.state, ...change};
        for (const listener of this.listeners) listener();
    }
}
