import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {calculateCourseProgress} from '../../src/learning/courses/course-progress.ts';
import {dismissSignInOffer, hasProgressToKeep, shouldOfferSignIn} from '../../src/infrastructure/cloud/cloud-prompt.ts';
import {CloudAccount} from '../../src/infrastructure/cloud/cloud-account.ts';
import {CloudError, cloudSchemaVersion} from '../../src/infrastructure/cloud/progress-cloud.ts';
import {decodeSnapshot} from '../../src/infrastructure/cloud/progress-snapshot.ts';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';

const alice = {uid: 'alice', name: 'Alice'};
const bob = {uid: 'bob', name: 'Bob'};
let databaseNumber = 0;

function createStorage(entries = {}) {
    const values = new Map(Object.entries(entries));
    return {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
        removeItem: key => values.delete(key),
        values,
    };
}

function setup(context, {user = null, next = alice, storage = createStorage(), delays, name, copies = new Map()} = {}) {
    const database = new ProgressDatabase(name ?? `account-${(databaseNumber += 1)}`);
    const calls = [];
    const server = {user, next, failure: null, signInError: null, reads: 0, writes: 0, loads: 0};
    const client = {
        currentUser: async () => server.user,
        async signIn() {
            if (server.signInError) throw server.signInError;
            return (server.user = server.next);
        },
        async signOut() {
            server.user = null;
        },
        confirmRecentSignIn: async () => calls.push('confirm'),
        async deleteUser() {
            calls.push('delete-user');
            server.user = null;
        },
        progress: uid => ({
            async load() {
                server.reads++;
                if (server.failure) throw new CloudError(server.failure);
                return copies.get(uid) ?? null;
            },
            async save(baseRevision, snapshot) {
                server.writes++;
                if ((copies.get(uid)?.revision ?? 0) !== baseRevision) throw new CloudError('conflict');
                copies.set(uid, {
                    schemaVersion: cloudSchemaVersion,
                    revision: baseRevision + 1,
                    lastSeenAt: Date.now(),
                    snapshot,
                });
            },
            async markSeen() {},
            async remove() {
                calls.push('remove');
                copies.delete(uid);
            },
        }),
    };
    const account = new CloudAccount(
        database,
        async () => {
            server.loads += 1;
            return client;
        },
        storage,
        delays,
    );
    const stop = account.start();
    context.after(() => {
        stop();
        return database.delete();
    });
    return {account, database, copies, calls, server, storage, state: () => account.getState()};
}

const lesson = lessonId => ({lessonId, contentRevision: 1, lastOpenedAt: 1});

test('a guest never loads the cloud client', async context => {
    const {database, server, state} = setup(context);
    await database.lessonProgress.put(lesson('one'));
    assert.equal(state().status, 'signed-out');
    assert.equal(state().dirty, false);
    assert.equal(server.loads, 0);
});

test('sign-in saves guest progress and remembers the account for the next page', async context => {
    const {account, database, copies, storage, state} = setup(context);
    await database.lessonProgress.put(lesson('one'));
    await account.signIn();
    assert.equal(state().status, 'idle');
    assert.equal(state().name, 'Alice');
    assert.equal(state().dirty, false);
    assert.ok(state().savedAt);
    assert.equal(copies.get('alice').revision, 1);

    await database.lessonProgress.put(lesson('two'));
    assert.equal(state().dirty, true);
    assert.equal(JSON.parse(storage.getItem('rdlearn.cloud-account')).dirty, true);

    await account.sync();
    assert.equal(state().dirty, false);
    assert.equal(copies.get('alice').revision, 2);
});

test('a closed Google window is not an error, a blocked one is explained', async context => {
    const {account, server, state} = setup(context);
    server.signInError = Object.assign(new Error('closed'), {code: 'auth/popup-closed-by-user'});
    await account.signIn();
    assert.deepEqual([state().status, state().error], ['signed-out', null]);
    server.signInError = Object.assign(new Error('blocked'), {code: 'auth/popup-blocked'});
    await account.signIn();
    assert.deepEqual([state().status, state().error], ['signed-out', 'popup-blocked']);
});

test('without a connection changes wait on the device', async context => {
    const {account, database, server, state} = setup(context);
    await account.signIn();
    await database.lessonProgress.put(lesson('one'));
    server.failure = 'offline';
    await account.sync();
    assert.deepEqual([state().status, state().error, state().dirty], ['idle', 'offline', true]);
    server.failure = null;
    await account.sync();
    assert.deepEqual([state().status, state().error, state().dirty], ['idle', null, false]);
});

async function until(condition) {
    for (const deadline = Date.now() + 5_000; !condition();) {
        assert.ok(Date.now() < deadline, 'nothing was saved in time');
        await new Promise(resolve => setTimeout(resolve, 5));
    }
}

test('a finished exercise is saved by itself without waiting for the interval', async context => {
    const delays = {save: 10, interval: 60_000, quotaRetry: 60_000};
    const {account, database, copies, state} = setup(context, {delays});
    await account.signIn();
    await database.lessonProgress.put(lesson('one'));
    await new Promise(resolve => setTimeout(resolve, 60));
    assert.equal(state().dirty, true, 'an opened lesson waits for the interval');

    await database.achievementEvents.put({type: 'exercise-completed', objectId: 'a', occurredAt: 1, xp: 10});
    await until(() => !state().dirty && state().status === 'idle');
    assert.equal(copies.get('alice').revision, 2);
});

test('a failed save is repeated by itself, a rejected one is not', async context => {
    const delays = {save: 10, interval: 20, quotaRetry: 20};
    const {account, database, server, state} = setup(context, {delays});
    await account.signIn();
    for (const failure of ['offline', 'quota', 'conflict', 'unknown']) {
        server.failure = failure;
        await database.lessonProgress.put(lesson(failure));
        await until(() => state().error === failure);
        server.failure = null;
        await until(() => !state().dirty && state().status === 'idle');
        assert.equal(state().error, null);
    }

    server.failure = 'denied';
    await database.lessonProgress.put(lesson('denied'));
    await until(() => state().error === 'denied');
    server.failure = null;
    await new Promise(resolve => setTimeout(resolve, 100));
    assert.deepEqual([state().error, state().dirty], ['denied', true]);
});

test('signing out keeps local progress, and an ended session is noticed', async context => {
    const {account, database, storage, server, state} = setup(context);
    await database.lessonProgress.put(lesson('one'));
    await account.signIn();
    await account.signOut();
    assert.equal(state().status, 'signed-out');
    assert.equal(storage.values.size, 0);
    assert.equal(await database.lessonProgress.count(), 1);

    await account.signIn();
    server.user = null;
    await account.sync();
    assert.equal(state().status, 'signed-out');
});

test('two tabs save changes made at once and stay signed in together', async context => {
    const shared = {name: 'account-two-tabs', copies: new Map(), storage: createStorage()};
    const first = setup(context, shared);
    await first.account.signIn();
    const second = setup(context, {...shared, user: alice});
    assert.equal(second.state().name, 'Alice');

    await first.database.lessonProgress.put(lesson('one'));
    await second.database.lessonProgress.put(lesson('two'));
    await Promise.all([first.account.sync(), second.account.sync()]);
    for (const tab of [first, second]) {
        assert.deepEqual([tab.state().status, tab.state().error, tab.state().dirty], ['idle', null, false]);
    }
    const saved = await decodeSnapshot(shared.copies.get('alice').snapshot);
    assert.deepEqual(saved.lessonProgress.map(record => record.lessonId).sort(), ['one', 'two']);

    // Firebase ends the session for every tab; the other one must notice instead of saving on.
    await first.account.signOut();
    second.server.user = null;
    await second.database.lessonProgress.put(lesson('three'));
    await second.account.sync();
    assert.equal(second.state().status, 'signed-out');
    assert.equal(await second.database.lessonProgress.count(), 3);
});

test('another account is not mixed in without an answer', async context => {
    const {account, database, copies, server, state} = setup(context);
    await database.lessonProgress.put(lesson('one'));
    await account.signIn();
    await account.signOut();
    server.next = bob;
    await account.signIn();
    assert.equal(state().status, 'other-account');
    assert.equal(copies.has('bob'), false);

    await account.resolveOtherAccount('discard');
    assert.equal(state().status, 'idle');
    assert.equal(copies.has('bob'), true);
    assert.equal(await database.lessonProgress.count(), 0);

    await account.signOut();
    server.next = alice;
    await account.signIn();
    await account.resolveOtherAccount('merge');
    assert.equal(await database.lessonProgress.count(), 1);
});

test('an account removed for inactivity comes back with the same progress and no question', async context => {
    const google = {googleId: 'google-alice'};
    const {account, database, copies, server, state} = setup(context, {next: {...alice, ...google}});
    await database.lessonProgress.put(lesson('one'));
    await account.signIn();

    copies.delete('alice');
    server.user = null;
    await account.sync();
    assert.equal(state().status, 'signed-out');
    assert.equal(await database.lessonProgress.count(), 1);

    server.next = {uid: 'alice-again', name: 'Alice', ...google};
    await account.signIn();
    assert.equal(state().status, 'idle');
    const saved = await decodeSnapshot(copies.get('alice-again').snapshot);
    assert.deepEqual(
        saved.lessonProgress.map(({lessonId}) => lessonId),
        ['one'],
    );

    // Somebody else on the same device still gets the question.
    await account.signOut();
    server.next = {...bob, googleId: 'google-bob'};
    await account.signIn();
    assert.equal(state().status, 'other-account');
});

test('deleting the account confirms the sign-in first and keeps local progress', async context => {
    const {account, database, calls, copies, state} = setup(context);
    await database.lessonProgress.put(lesson('one'));
    await account.signIn();
    await account.deleteAccount();
    assert.deepEqual(calls, ['confirm', 'remove', 'delete-user']);
    assert.equal(copies.size, 0);
    assert.equal(state().status, 'signed-out');
    assert.equal(await database.lessonProgress.count(), 1);
});

test('the sign-in offer stays away from code and after a refusal', () => {
    const storage = createStorage();
    const now = 1_800_000_000_000;
    for (const path of ['/', '/learn', '/learn/csharp-basic', '/practice', '/progress']) {
        assert.equal(shouldOfferSignIn(path, storage, now), true, path);
    }
    for (const path of ['/practice/cs-ex-001', '/playground/', '/learn/csharp-basic/cs-lesson-001']) {
        assert.equal(shouldOfferSignIn(path, storage, now), false, path);
    }
    dismissSignInOffer(storage, now);
    assert.equal(shouldOfferSignIn('/', storage, now + 6 * 24 * 60 * 60 * 1000), false);
    assert.equal(shouldOfferSignIn('/', storage, now + 8 * 24 * 60 * 60 * 1000), true);
});

test('the sign-in offer waits for the first finished lesson or task', async context => {
    const {database} = setup(context);
    assert.equal(await hasProgressToKeep(database), false);
    await database.lessonProgress.put({lessonId: 'one', contentRevision: 1, lastOpenedAt: 1});
    assert.equal(await hasProgressToKeep(database), false);
    await database.lessonProgress.put({lessonId: 'one', contentRevision: 1, lastOpenedAt: 1, completedAt: 2});
    assert.equal(await hasProgressToKeep(database), true);
});

test('quota blocks urgent, direct and restored sync until retry; changes stay local', async context => {
    const delays = {save: 5, interval: 10, quotaRetry: 60000};
    const {account, database, server, storage, state} = setup(context, {delays});
    server.failure = 'quota';
    await account.signIn();
    assert.equal(state().error, 'quota');
    server.failure = null;
    await database.achievementEvents.put({type: 'exercise-completed', objectId: 'a', occurredAt: 1, xp: 10});
    await account.sync();
    const restored = setup(context, {storage, delays, user: alice});
    await new Promise(resolve => setTimeout(resolve, 40));
    assert.equal(restored.server.loads, 0);
    assert.equal(server.reads, 1);
    assert.equal(state().dirty, true);
    assert.equal(await database.achievementEvents.count(), 1);
});

test('unchanged sync only loads, changed sync saves once', async context => {
    const {account, database, server} = setup(context);
    await account.signIn();
    await account.sync();
    assert.deepEqual([server.reads, server.writes], [2, 1]);
    await database.lessonProgress.put(lesson('one'));
    await account.sync();
    assert.deepEqual([server.reads, server.writes], [3, 2]);
});

test('offline city lights merge with independent progress and survive a fresh sign-in', async context => {
    const copies = new Map();
    const laptop = setup(context, {copies, delays: {save: 10, interval: 100, quotaRetry: 60000}});
    const phone = setup(context, {copies});
    const exercises = ['cs-ex-001', 'cs-ex-002', 'cs-ex-045'].map(id => ({id, revision: 2}));
    const course = {modules: [{lessons: [{exercises}]}]};
    async function lights(device) {
        const records = await device.database.exerciseProgress.toArray();
        return [...calculateCourseProgress(course, records).completedExerciseIds];
    }
    async function solve(device, exerciseId, revision = 2) {
        await device.database.exerciseProgress.put({
            exerciseId,
            contentRevision: revision,
            completedRevision: revision,
            attempts: 1,
            solutionViewed: false,
            completedAt: 100,
            completionSource: 'checked',
        });
        await device.database.achievementEvents.put({
            type: 'exercise-completed',
            objectId: exerciseId,
            occurredAt: 100,
            xp: 10,
        });
    }

    await laptop.account.signIn();
    await phone.account.signIn();
    laptop.server.failure = 'offline';
    await solve(laptop, 'cs-ex-001');
    await solve(laptop, 'cs-ex-002', 1);
    await until(() => laptop.state().error === 'offline');
    assert.equal(laptop.state().dirty, true);
    assert.deepEqual(await lights(laptop), ['cs-ex-001']);

    await solve(phone, 'cs-ex-045');
    await phone.account.sync();
    assert.deepEqual(await lights(phone), ['cs-ex-045']);
    laptop.server.failure = null;
    await until(() => !laptop.state().dirty && laptop.state().status === 'idle');
    await phone.account.sync();
    const fresh = setup(context, {copies});
    await fresh.account.signIn();
    for (const device of [laptop, phone, fresh]) {
        assert.deepEqual(await lights(device), ['cs-ex-001', 'cs-ex-045']);
        assert.equal(await device.database.achievementEvents.count(), 3);
        assert.equal(device.state().error, null);
    }
});
