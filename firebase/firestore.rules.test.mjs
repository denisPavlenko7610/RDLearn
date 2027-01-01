// Runs against the emulator: npm run test:firestore
import assert from 'node:assert/strict';
import {after, beforeEach, test} from 'node:test';
import 'fake-indexeddb/auto';
import {deleteApp, initializeApp} from 'firebase/app';
import {
    Bytes,
    Timestamp,
    collection,
    collectionGroup,
    connectFirestoreEmulator,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    getFirestore,
    serverTimestamp,
    setDoc,
    setLogLevel,
    updateDoc,
} from 'firebase/firestore/lite';
import {createFirestoreCloud} from '../apps/web/src/infrastructure/cloud/firestore-cloud.ts';
import {syncProgress} from '../apps/web/src/infrastructure/cloud/progress-sync.ts';
import {ProgressDatabase} from '../apps/web/src/infrastructure/progress/database.ts';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
// Rejected requests are expected here.
setLogLevel('silent');
assert.ok(emulator, 'Start the tests with npm run test:firestore');
const [host, port] = emulator.split(':');
const projectId = process.env.GCLOUD_PROJECT;
const apps = [];

function connect(mockUserToken) {
    const app = initializeApp({projectId, apiKey: 'emulator'}, `client-${apps.length}`);
    apps.push(app);
    const firestore = getFirestore(app);
    connectFirestoreEmulator(firestore, host, Number(port), mockUserToken ? {mockUserToken} : undefined);
    return firestore;
}

const admin = connect('owner');
const alice = connect({sub: 'alice'});
const bob = connect({sub: 'bob'});
const guest = connect();

const copyOf = (firestore, uid = 'alice') => doc(firestore, 'users', uid, 'progress', 'main');
const snapshot = size => Bytes.fromUint8Array(new Uint8Array(size).fill(1));
const copy = fields => ({
    schemaVersion: 1,
    revision: 1,
    updatedAt: serverTimestamp(),
    lastSeenAt: serverTimestamp(),
    snapshot: snapshot(10),
    ...fields,
});
const daysAgo = days => Timestamp.fromMillis(Date.now() - days * 24 * 60 * 60 * 1000);
const stored = fields => copy({updatedAt: daysAgo(40), lastSeenAt: daysAgo(40), ...fields});
const denied = action => assert.rejects(action, error => error.code === 'permission-denied');

beforeEach(async () => {
    const url = `http://${emulator}/emulator/v1/projects/${projectId}/databases/(default)/documents`;
    assert.ok((await fetch(url, {method: 'DELETE'})).ok);
});
after(() => Promise.all(apps.map(deleteApp)));

test('the owner creates, reads, replaces and deletes the copy', async () => {
    await setDoc(copyOf(alice), copy());
    await setDoc(copyOf(alice), copy({revision: 2}));
    assert.equal((await getDoc(copyOf(alice))).data().revision, 2);
    await deleteDoc(copyOf(alice));
    assert.equal((await getDoc(copyOf(alice))).exists(), false);
});

test('nobody else can read, write or delete the copy', async () => {
    await setDoc(copyOf(admin), stored());
    for (const other of [bob, guest]) {
        await denied(getDoc(copyOf(other)));
        await denied(setDoc(copyOf(other), copy({revision: 2})));
        await denied(updateDoc(copyOf(other), {lastSeenAt: serverTimestamp()}));
        await denied(deleteDoc(copyOf(other)));
    }
    await denied(setDoc(copyOf(guest, 'bob'), copy()));
});

test('learners cannot be listed and other paths are closed', async () => {
    await setDoc(copyOf(admin), stored());
    await denied(getDocs(collection(alice, 'users')));
    await denied(getDocs(collection(alice, 'users', 'alice', 'progress')));
    await denied(getDocs(collectionGroup(alice, 'progress')));
    await denied(setDoc(doc(alice, 'users', 'alice'), copy()));
    await denied(setDoc(doc(alice, 'users', 'alice', 'progress', 'second'), copy()));
});

test('a new copy with a wrong shape is rejected', async () => {
    const withoutSnapshot = copy();
    delete withoutSnapshot.snapshot;
    for (const wrong of [
        withoutSnapshot,
        copy({email: 'alice@example.com'}),
        copy({revision: 2}),
        copy({revision: '1'}),
        copy({schemaVersion: 0}),
        copy({snapshot: 'text'}),
        copy({snapshot: snapshot(0)}),
        copy({snapshot: snapshot(204_801)}),
        copy({updatedAt: Timestamp.now()}),
        copy({lastSeenAt: Timestamp.now()}),
    ]) {
        await denied(setDoc(copyOf(alice), wrong));
    }
    await setDoc(copyOf(alice), copy({snapshot: snapshot(204_800)}));
});

test('a replacement needs the next revision and no older schema', async () => {
    await setDoc(copyOf(admin), stored({revision: 5, schemaVersion: 2}));
    for (const revision of [1, 4, 5, 7]) {
        await denied(setDoc(copyOf(alice), copy({revision, schemaVersion: 2})));
    }
    await denied(setDoc(copyOf(alice), copy({revision: 6, schemaVersion: 1})));
    await setDoc(copyOf(alice), copy({revision: 6, schemaVersion: 2}));
});

test('a visit is marked with server time, alone and at most once in 30 days', async () => {
    await setDoc(copyOf(admin), stored({lastSeenAt: daysAgo(29)}));
    await denied(updateDoc(copyOf(alice), {lastSeenAt: serverTimestamp()}));

    await setDoc(copyOf(admin), stored({lastSeenAt: daysAgo(31)}));
    await denied(updateDoc(copyOf(alice), {lastSeenAt: Timestamp.now()}));
    await denied(updateDoc(copyOf(alice), {lastSeenAt: serverTimestamp(), snapshot: snapshot(5)}));
    await updateDoc(copyOf(alice), {lastSeenAt: serverTimestamp()});
    await denied(updateDoc(copyOf(alice), {lastSeenAt: serverTimestamp()}));
});

test('the adapter works within the rules and reports a conflict', async () => {
    const phone = createFirestoreCloud(alice, 'alice');
    const laptop = createFirestoreCloud(alice, 'alice');
    assert.equal(await phone.load(), null);
    await phone.save(0, new Uint8Array([1, 2]));
    const loaded = await laptop.load();
    assert.equal(loaded.revision, 1);
    assert.deepEqual([...loaded.snapshot], [1, 2]);
    await laptop.save(1, new Uint8Array([3]));
    await assert.rejects(phone.save(1, new Uint8Array([4])), {kind: 'conflict'});
    await assert.rejects(createFirestoreCloud(bob, 'alice').load(), {kind: 'denied'});

    await setDoc(copyOf(admin), stored({lastSeenAt: daysAgo(31)}));
    await phone.markSeen();
    await phone.remove();
    assert.equal(await phone.load(), null);
});

test('sync operation counts separate adapter calls from transaction reads and writes', async context => {
    const operations = [];
    const observe = operation => operations.push(operation);
    const operationCounts = () => Object.fromEntries(
        ['adapter.load', 'adapter.save', 'transaction.get', 'transaction.set']
            .map(operation => [operation, operations.filter(entry => entry === operation).length]),
    );
    const database = new ProgressDatabase('operation-counts');
    const cloud = createFirestoreCloud(alice, 'alice', observe);
    context.after(() => database.delete());

    await syncProgress(database, cloud, 'alice');
    operations.length = 0;
    await syncProgress(database, cloud, 'alice');
    assert.deepEqual(operationCounts(), {
        'adapter.load': 1,
        'adapter.save': 0,
        'transaction.get': 0,
        'transaction.set': 0,
    });

    operations.length = 0;
    await database.lessonProgress.put({lessonId: 'one', contentRevision: 1, lastOpenedAt: 1, completedAt: 2});
    await syncProgress(database, cloud, 'alice');
    assert.deepEqual(operationCounts(), {
        'adapter.load': 1,
        'adapter.save': 1,
        'transaction.get': 1,
        'transaction.set': 1,
    });

    const current = await cloud.load();
    operations.length = 0;
    const competingCloud = createFirestoreCloud(alice, 'alice', observe);
    const save = cloud.save.bind(cloud);
    let raced = false;
    cloud.save = async (baseRevision, snapshot) => {
        if (!raced) {
            raced = true;
            await competingCloud.save(baseRevision, current.snapshot);
        }
        return save(baseRevision, snapshot);
    };
    await database.bookmarks.put({targetType: 'lesson', targetId: 'lesson-two', createdAt: 3});
    await syncProgress(database, cloud, 'alice');
    assert.equal(raced, true);
    assert.deepEqual(operationCounts(), {
        'adapter.load': 2,
        'adapter.save': 3,
        'transaction.get': 3,
        'transaction.set': 2,
    });
});

test('two devices saving at once share their progress within the rules', async context => {
    // Separate connections, as on two real devices.
    const devices = [alice, connect({sub: 'alice'})].map((firestore, index) => {
        const database = new ProgressDatabase(`rules-device-${index}`);
        context.after(() => database.delete());
        return {database, cloud: createFirestoreCloud(firestore, 'alice')};
    });
    const sync = ({database, cloud}) => syncProgress(database, cloud, 'alice');
    const finish = async ({database}, objectId) => {
        await database.lessonProgress.put({lessonId: objectId, contentRevision: 1, lastOpenedAt: 1, completedAt: 2});
        await database.achievementEvents.put({type: 'lesson-completed', objectId, occurredAt: 2, xp: 10});
    };
    const lessons = async ({database}) => (await database.lessonProgress.toArray()).map(({lessonId}) => lessonId);
    const [phone, laptop] = devices;

    await finish(phone, 'one');
    await finish(laptop, 'two');
    await Promise.all(devices.map(sync));
    await Promise.all(devices.map(sync));
    for (const device of devices) {
        assert.deepEqual((await lessons(device)).sort(), ['one', 'two']);
        const events = await device.database.achievementEvents.toArray();
        assert.equal(events.reduce((total, {xp}) => total + xp, 0), 20);
    }
    const {revision} = await phone.cloud.load();
    await sync(phone);
    assert.equal((await phone.cloud.load()).revision, revision, 'nothing changed, nothing is written');

    // The copy is deleted on one device: the other one restores it and loses nothing.
    await phone.cloud.remove();
    await sync(laptop);
    assert.equal((await phone.cloud.load()).revision, 1);
    assert.deepEqual((await lessons(laptop)).sort(), ['one', 'two']);
});
