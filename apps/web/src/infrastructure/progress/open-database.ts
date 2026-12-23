import type {ProgressDatabase} from './database';

/**
 * Opens the database so that a page left too early cannot block it.
 *
 * The browser may freeze a page in its back/forward cache while that page is still creating the database. The database
 * then stays locked and every later page waits forever. A frozen page is discarded when a message arrives for it, so
 * each page listens until its database is open and starts by messaging the ones before it.
 */
export function openProgressDatabase(database: ProgressDatabase) {
    const channel = 'BroadcastChannel' in globalThis ? new BroadcastChannel('rdlearn-database-opening') : undefined;
    channel?.addEventListener('message', () => undefined);
    channel?.postMessage('discard frozen pages');
    void database
        .open()
        // The first real request reports the same error to the learner.
        .catch(() => undefined)
        .finally(() => channel?.close());
}
