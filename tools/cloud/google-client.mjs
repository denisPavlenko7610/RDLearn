import {createSign} from 'node:crypto';
import {readFile, realpath} from 'node:fs/promises';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

const tokenUrl = 'https://oauth2.googleapis.com/token';
const pageSize = 1000;
const retryDelaysMs = [1_000, 4_000, 15_000];

/** Holds only the status: Google puts document paths, and so learner IDs, into its messages. */
export class GoogleError extends Error {
    constructor(status, code, options) {
        super(`Google API: ${status} ${code}`, options);
        this.name = 'GoogleError';
        this.status = status;
        this.code = code;
    }
}

/** Reads the service account key named by GOOGLE_APPLICATION_CREDENTIALS and keeps it out of the repository. */
export async function readServiceAccount(file, repositoryRoot) {
    if (!file) throw new Error('Укажи путь к ключу в GOOGLE_APPLICATION_CREDENTIALS.');
    const relative = path.relative(await realpath(repositoryRoot), await realpath(file));
    const outside = relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative);
    if (!outside) throw new Error('Ключ лежит внутри репозитория. Перенеси его в другую папку.');
    let key;
    try {
        key = JSON.parse(await readFile(file, 'utf8'));
    } catch {
        // The parser quotes the text it failed on, which here is the key.
        throw new Error('Файл ключа не читается как JSON.');
    }
    if (!key?.project_id || !key.client_email || !key.private_key) throw new Error('Это не ключ сервисного аккаунта.');
    return key;
}

export function serviceAccountToken(key, {fetch = globalThis.fetch, now = Date.now} = {}) {
    const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
    let current;
    async function request() {
        const issuedAt = Math.floor(now() / 1000);
        const unsigned = `${encode({alg: 'RS256', typ: 'JWT'})}.${encode({
            iss: key.client_email,
            scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit',
            aud: tokenUrl,
            iat: issuedAt,
            exp: issuedAt + 3600,
        })}`;
        const signature = createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url');
        const response = await fetch(tokenUrl, {
            method: 'POST',
            body: new URLSearchParams({
                grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                assertion: `${unsigned}.${signature}`,
            }),
        });
        if (!response.ok) throw new GoogleError(response.status, 'TOKEN_REJECTED');
        const {access_token: token, expires_in: lifetime} = await response.json();
        return {token, expiresAt: now() + lifetime * 1000};
    }
    return async () => {
        // A long run outlives one token.
        if (!current || (await current).expiresAt - now() < 5 * 60_000) current = request();
        return (await current).token;
    };
}

/** The few administrative calls the cleanup needs. They bypass firestore.rules. */
export function createGoogleClient({
    projectId,
    getToken,
    firestoreOrigin = 'https://firestore.googleapis.com',
    authOrigin = 'https://identitytoolkit.googleapis.com',
    fetch = globalThis.fetch,
    retryDelays = retryDelaysMs,
}) {
    const documents = `projects/${projectId}/databases/(default)/documents`;
    const firestore = `${firestoreOrigin}/v1/${documents}`;
    const accounts = `${authOrigin}/v1/projects/${projectId}/accounts`;
    const copyName = uid => `${documents}/users/${uid}/progress/main`;

    async function attempt(method, url, body) {
        const headers = {authorization: `Bearer ${await getToken()}`, 'content-type': 'application/json'};
        let response;
        try {
            response = await fetch(url, {method, headers, body: body && JSON.stringify(body)});
        } catch (error) {
            throw new GoogleError(0, 'NETWORK', {cause: error.cause?.code});
        }
        const result = await response.json().catch(() => null);
        if (response.ok) return result;
        const error = (Array.isArray(result) ? result[0] : result)?.error;
        // Identity Toolkit names the reason in the message, Firestore in the status.
        const reason = /^[A-Z_]+$/.exec(error?.message ?? '')?.[0];
        throw new GoogleError(response.status, reason ?? error?.status ?? 'UNKNOWN');
    }

    async function call(method, url, body) {
        for (let retry = 0; ; retry += 1) {
            try {
                return await attempt(method, url, body);
            } catch (error) {
                const temporary = [0, 429, 500, 502, 503, 504].includes(error.status);
                if (!temporary || retry >= retryDelays.length) throw error;
                await delay(retryDelays[retry]);
            }
        }
    }

    const seenAt = document => {
        const time = Date.parse(document.fields?.lastSeenAt?.timestampValue ?? '');
        return Number.isNaN(time) ? null : time;
    };
    const activeAt = ({createdAt, lastLoginAt, lastRefreshAt}) => {
        const times = [Number(createdAt), Number(lastLoginAt), Date.parse(lastRefreshAt ?? '')].filter(time => time > 0);
        return times.length > 0 ? Math.max(...times) : null;
    };

    return {
        /**
         * Reads the visit date of every copy. A query by date would need a separate index
         * and would silently miss the copies without a date.
         */
        async *listCopies() {
            let cursor;
            for (;;) {
                const page = (
                    await call('POST', `${firestore}:runQuery`, {
                        structuredQuery: {
                            select: {fields: [{fieldPath: 'lastSeenAt'}]},
                            from: [{collectionId: 'progress', allDescendants: true}],
                            orderBy: [{field: {fieldPath: '__name__'}, direction: 'ASCENDING'}],
                            limit: pageSize,
                            ...(cursor && {startAt: {values: [{referenceValue: cursor}], before: false}}),
                        },
                    })
                ).flatMap(({document}) => document ?? []);
                for (const document of page) {
                    const uid = /\/documents\/users\/([^/]+)\/progress\/main$/.exec(document.name)?.[1];
                    if (uid) yield {uid, lastSeenAt: seenAt(document)};
                }
                if (page.length < pageSize) return;
                cursor = page.at(-1).name;
            }
        },
        async *listAccounts() {
            let pageToken;
            do {
                const query = new URLSearchParams({maxResults: String(pageSize)});
                if (pageToken) query.set('nextPageToken', pageToken);
                const {users = [], nextPageToken} = await call('GET', `${accounts}:batchGet?${query}`);
                for (const user of users) yield {uid: user.localId, activeAt: activeAt(user)};
                pageToken = users.length > 0 ? nextPageToken : undefined;
            } while (pageToken);
        },
        async snapshotSizes(uids) {
            if (uids.length === 0) return [];
            const found = await call('POST', `${firestore}:batchGet`, {
                documents: uids.map(copyName),
                mask: {fieldPaths: ['snapshot']},
            });
            return found.flatMap(({found: document}) =>
                document ? [Buffer.byteLength(document.fields?.snapshot?.bytesValue ?? '', 'base64')] : [],
            );
        },
        async readCopy(uid) {
            try {
                const document = await call('GET', `${firestore}/users/${encodeURIComponent(uid)}/progress/main?mask.fieldPaths=lastSeenAt`);
                return {lastSeenAt: seenAt(document), updateTime: document.updateTime};
            } catch (error) {
                if (error.status === 404) return null;
                throw error;
            }
        },
        /** Returns false when the copy has changed since it was read. */
        async deleteCopy(uid, updateTime) {
            // A commit, because the emulator loses the precondition of a plain DELETE.
            const write = {delete: copyName(uid), currentDocument: {updateTime}};
            try {
                await call('POST', `${firestore}:commit`, {writes: [write]});
                return true;
            } catch (error) {
                if (['FAILED_PRECONDITION', 'NOT_FOUND', 'ABORTED'].includes(error.code)) return false;
                throw error;
            }
        },
        async readAccount(uid) {
            const {users = []} = await call('POST', `${accounts}:lookup`, {localId: [uid]});
            return users.length > 0 ? {activeAt: activeAt(users[0])} : null;
        },
        async deleteAccount(uid) {
            try {
                await call('POST', `${accounts}:delete`, {localId: uid});
            } catch (error) {
                if (error.code !== 'USER_NOT_FOUND') throw error;
            }
        },
    };
}
