// Runs against the emulators: npm run test:firestore
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createVerify, generateKeyPairSync} from 'node:crypto';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {beforeEach, test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {deleteInactive, estimateBytes, findInactive, inactiveMs, run} from '../tools/cloud/clean-inactive.mjs';
import {createGoogleClient, GoogleError, readServiceAccount, serviceAccountToken} from '../tools/cloud/google-client.mjs';

const {FIRESTORE_EMULATOR_HOST: firestoreHost, FIREBASE_AUTH_EMULATOR_HOST: authHost, GCLOUD_PROJECT} = process.env;
assert.ok(firestoreHost && authHost, 'Start the tests with npm run test:firestore');

const root = fileURLToPath(new URL('../', import.meta.url));
const documents = `http://${firestoreHost}/v1/projects/${GCLOUD_PROJECT}/databases/(default)/documents`;
const accounts = `http://${authHost}/identitytoolkit.googleapis.com/v1/projects/${GCLOUD_PROJECT}/accounts`;
const now = Date.now();
const cutoff = now - inactiveMs;
const day = 24 * 60 * 60 * 1000;
const old = now - 400 * day;

const client = createGoogleClient({
    projectId: GCLOUD_PROJECT,
    getToken: () => 'owner',
    firestoreOrigin: `http://${firestoreHost}`,
    authOrigin: `http://${authHost}/identitytoolkit.googleapis.com`,
});

async function request(method, url, body) {
    const response = await fetch(url, {
        method,
        headers: {authorization: 'Bearer owner', 'content-type': 'application/json'},
        body: body && JSON.stringify(body),
    });
    assert.ok(response.ok, `${method} ${response.status} ${await response.clone().text()}`);
    return response.json();
}

const putCopy = (uid, lastSeenAt, bytes = 1024) =>
    request('PATCH', `${documents}/users/${uid}/progress/main`, {
        fields: {
            ...(lastSeenAt !== null && {lastSeenAt: {timestampValue: new Date(lastSeenAt).toISOString()}}),
            snapshot: {bytesValue: Buffer.alloc(bytes, 1).toString('base64')},
        },
    });
const putAccount = (uid, activeAt) =>
    request('POST', `${accounts}:batchCreate`, {
        users: [{localId: uid, createdAt: String(activeAt), lastLoginAt: String(activeAt)}],
    });
async function putLearner(uid, lastSeenAt, activeAt = lastSeenAt) {
    await putCopy(uid, lastSeenAt);
    await putAccount(uid, activeAt);
}
async function remaining() {
    const uids = async list => (await Array.fromAsync(list)).map(({uid}) => uid).sort();
    return {copies: await uids(client.listCopies()), accounts: await uids(client.listAccounts())};
}

beforeEach(async () => {
    await request(
        'DELETE',
        `http://${firestoreHost}/emulator/v1/projects/${GCLOUD_PROJECT}/databases/(default)/documents`,
    );
    await request('DELETE', `http://${authHost}/emulator/v1/projects/${GCLOUD_PROJECT}/accounts`);
});

test('only copies older than a year are found, the oldest first', async () => {
    await putLearner('older', cutoff - day);
    await putLearner('just-over', cutoff - 1);
    await putLearner('exactly', cutoff);
    await putLearner('fresh', now);
    const found = await findInactive(client, now);
    assert.deepEqual(found.copies, ['older', 'just-over']);
    assert.deepEqual([found.total, found.undated, found.leftovers.length], [4, 0, 0]);
    // At least twelve calendar months, also across a leap day.
    const leap = Date.UTC(2028, 11, 27);
    assert.ok(leap - inactiveMs <= Date.UTC(2027, 11, 27));
});

test('a copy without a date is counted apart and kept', async () => {
    await putCopy('undated', null);
    await putAccount('undated', old);
    const {undated, copies, leftovers} = await findInactive(client, now);
    assert.deepEqual([undated, copies, leftovers], [1, [], []]);
    assert.deepEqual(await deleteInactive(client, ['undated'], cutoff), {copies: 0, accounts: 0, kept: 1});
    assert.deepEqual(await remaining(), {copies: ['undated'], accounts: ['undated']});
});

test('a recent visit known only to the account protects the copy', async () => {
    await putLearner('visitor', cutoff - day, cutoff + 20 * day);
    assert.deepEqual((await findInactive(client, now)).copies, []);
});

test('the copy and the account are deleted, other learners stay', async () => {
    await putLearner('gone', old);
    await putLearner('fresh', now);
    await putCopy('no-account', old);
    const {copies} = await findInactive(client, now);
    assert.deepEqual(await deleteInactive(client, copies, cutoff), {copies: 2, accounts: 2, kept: 0});
    assert.deepEqual(await remaining(), {copies: ['fresh'], accounts: ['fresh']});
});

test('a learner who returns after the count keeps everything', async () => {
    await putLearner('saved', old);
    await putLearner('racing', old);
    await putLearner('signed-in', old);
    const {copies} = await findInactive(client, now);

    await putCopy('saved', now);
    await request('POST', `${accounts}:update`, {localId: 'signed-in', lastLoginAt: String(now)});
    const racing = {
        ...client,
        async deleteCopy(uid, updateTime) {
            // The visit lands between the second reading and the deletion.
            if (uid === 'racing') await putCopy('racing', now);
            return client.deleteCopy(uid, updateTime);
        },
    };
    assert.deepEqual(await deleteInactive(racing, copies, cutoff), {copies: 0, accounts: 0, kept: 3});
    const everyone = ['racing', 'saved', 'signed-in'];
    assert.deepEqual(await remaining(), {copies: everyone, accounts: everyone});
});

test('a learner who returns between the two deletions keeps the account', async () => {
    await putLearner('back', old);
    const returning = {
        ...client,
        async deleteCopy(uid, updateTime) {
            const deleted = await client.deleteCopy(uid, updateTime);
            await request('POST', `${accounts}:update`, {localId: uid, lastLoginAt: String(now)});
            await putCopy(uid, now);
            return deleted;
        },
    };
    assert.deepEqual(await deleteInactive(returning, ['back'], cutoff), {copies: 1, accounts: 0, kept: 1});
    assert.deepEqual(await remaining(), {copies: ['back'], accounts: ['back']});
});

test('a run interrupted between the two deletions is finished by the next one', async () => {
    await putLearner('gone', old);
    const broken = {
        ...client,
        deleteAccount: async () => {
            throw new GoogleError(503, 'UNAVAILABLE');
        },
    };
    const printed = [];
    const print = line => printed.push(line);
    const answer = async () => '1';
    await assert.rejects(run({args: ['--delete'], client: broken, ask: answer, print, now}), GoogleError);
    assert.match(printed.at(-1), /копий: 1, учётных записей: 0/);
    assert.deepEqual(await remaining(), {copies: [], accounts: ['gone']});

    assert.deepEqual((await findInactive(client, now)).leftovers, ['gone']);
    await run({args: ['--delete'], client, ask: answer, print, now});
    assert.deepEqual(await remaining(), {copies: [], accounts: []});
    assert.equal(await run({args: ['--delete'], client, ask: assert.fail, print, now}), null);
});

test('deletion needs the flag and the exact number, and stops at the limit', async () => {
    for (const uid of ['learner-a', 'learner-b', 'learner-c']) await putLearner(uid, old);
    const printed = [];
    const start = (args, answer, limit) =>
        run({args, client, print: line => printed.push(line), now, limit, ask: async () => answer});

    assert.equal(await run({args: [], client, print: line => printed.push(line), now, ask: assert.fail}), null);
    await assert.rejects(start(['--delet'], '3'));
    for (const wrong of ['', 'да', '2', '03']) assert.equal(await start(['--delete'], wrong), null);
    assert.equal((await remaining()).copies.length, 3);

    assert.equal((await start(['--delete'], '2', 2)).accounts, 2);
    assert.equal((await remaining()).copies.length, 1);
    assert.doesNotMatch(printed.join('\n'), /learner-/);
});

test('long lists are read page by page and the size is estimated from a sample', async () => {
    const uids = Array.from({length: 1005}, (_, index) => `learner-${String(index).padStart(4, '0')}`);
    for (let start = 0; start < uids.length; start += 100) {
        await Promise.all(uids.slice(start, start + 100).map(uid => putCopy(uid, old, 2000)));
    }
    await request('POST', `${accounts}:batchCreate`, {
        users: uids.slice(0, 1000).map(localId => ({localId, createdAt: String(old)})),
    });
    await putAccount('learner-9999', old);
    const {copies, leftovers} = await findInactive(client, now);
    assert.equal(copies.length, 1005);
    assert.deepEqual(leftovers, ['learner-9999']);
    assert.equal(await estimateBytes(client, copies), 2000 * 1005);
});

test('the command counts without deleting and refuses half an emulator', async () => {
    await putLearner('gone', Date.now() - 400 * day);
    const start = env =>
        new Promise(resolve => {
            const child = spawn(process.execPath, ['tools/cloud/clean-inactive.mjs'], {
                cwd: root,
                env: {...process.env, ...env},
            });
            let output = '';
            child.stdout.on('data', data => (output += data));
            child.stderr.on('data', data => (output += data));
            child.on('close', code => resolve({code, output}));
        });
    const counted = await start({});
    assert.equal(counted.code, 0, counted.output);
    assert.match(counted.output, /больше года: 1,/);
    assert.equal((await start({FIREBASE_AUTH_EMULATOR_HOST: ''})).code, 1);
    assert.deepEqual(await remaining(), {copies: ['gone'], accounts: ['gone']});
});

test('a key inside the repository is refused and errors do not quote it', async context => {
    const folder = await mkdtemp(path.join(tmpdir(), 'rdlearn-key-'));
    context.after(() => rm(folder, {recursive: true}));
    const file = path.join(folder, 'key.json');
    const key = {project_id: 'demo', client_email: 'test@example.com', private_key: 'not-a-real-key'};
    await writeFile(file, JSON.stringify(key));
    assert.deepEqual(await readServiceAccount(file, root), key);
    await assert.rejects(readServiceAccount(file, folder), /внутри репозитория/);
    await assert.rejects(readServiceAccount(undefined, root), /GOOGLE_APPLICATION_CREDENTIALS/);
    await writeFile(file, 'private-text');
    await assert.rejects(readServiceAccount(file, root), error => !error.message.includes('private-text'));
});

test('the key signs a token request and the token is replaced before it expires', async () => {
    const {privateKey, publicKey} = generateKeyPairSync('rsa', {
        modulusLength: 2048,
        privateKeyEncoding: {type: 'pkcs8', format: 'pem'},
        publicKeyEncoding: {type: 'spki', format: 'pem'},
    });
    let time = now;
    let requests = 0;
    const getToken = serviceAccountToken(
        {client_email: 'test@example.com', private_key: privateKey},
        {
            now: () => time,
            fetch: async (url, {body}) => {
                const [header, claims, signature] = body.get('assertion').split('.');
                assert.ok(createVerify('RSA-SHA256').update(`${header}.${claims}`).verify(publicKey, signature, 'base64url'));
                assert.equal(JSON.parse(Buffer.from(claims, 'base64url')).aud, url);
                requests += 1;
                return Response.json({access_token: `token-${requests}`, expires_in: 3600});
            },
        },
    );
    assert.deepEqual(await Promise.all([getToken(), getToken()]), ['token-1', 'token-1']);
    time += 56 * 60_000;
    assert.equal(await getToken(), 'token-2');
});

test('a temporary failure is retried and errors carry no learner ID', async () => {
    let failures = 1;
    const flaky = createGoogleClient({
        projectId: 'demo',
        getToken: () => 'owner',
        retryDelays: [0],
        fetch: async () => {
            const status = failures-- > 0 ? 503 : 403;
            return Response.json({error: {status: 'DENIED', message: 'documents/users/secret-learner'}}, {status});
        },
    });
    await assert.rejects(flaky.deleteCopy('secret-learner', ''), error => {
        assert.equal(error.status, 403);
        assert.doesNotMatch(error.message, /secret-learner/);
        return true;
    });
});
