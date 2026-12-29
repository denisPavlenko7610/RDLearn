import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {CloudError, cloudSchemaVersion} from '../../src/infrastructure/cloud/progress-cloud.ts';
import {
    decodeSnapshot,
    encodeSnapshot,
    serializeCloudRecords,
} from '../../src/infrastructure/cloud/progress-snapshot.ts';
import {belongsToAnotherAccount, syncProgress} from '../../src/infrastructure/cloud/progress-sync.ts';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {StartRepository} from '../../src/infrastructure/progress/start-repository.ts';
import {LessonPlaceRepository} from '../../src/infrastructure/progress/lesson-place-repository.ts';

const day = 24 * 60 * 60 * 1000;
let databaseNumber = 0;

function createMemoryCloud() {
    const cloud = {
        copy: null,
        saves: 0,
        marks: 0,
        failure: null,
        beforeSave: null,
        async load() {
            if (cloud.failure) throw new CloudError(cloud.failure);
            return cloud.copy;
        },
        async save(baseRevision, snapshot) {
            await cloud.beforeSave?.();
            if (cloud.failure) throw new CloudError(cloud.failure);
            if ((cloud.copy?.revision ?? 0) !== baseRevision) throw new CloudError('conflict');
            cloud.saves += 1;
            cloud.copy = {
                schemaVersion: cloudSchemaVersion,
                revision: baseRevision + 1,
                lastSeenAt: Date.now(),
                snapshot,
            };
        },
        async markSeen() {
            cloud.marks += 1;
        },
        async remove() {
            cloud.copy = null;
        },
    };
    return cloud;
}

function createDevice(context) {
    const database = new ProgressDatabase(`sync-${(databaseNumber += 1)}`);
    context.after(() => database.delete());
    return database;
}

async function complete(database, exerciseId, occurredAt = 100) {
    await database.exerciseProgress.put({
        exerciseId,
        contentRevision: 1,
        attempts: 1,
        solutionViewed: false,
        completedAt: occurredAt,
        completedRevision: 1,
        completionSource: 'checked',
    });
    await database.achievementEvents.put({type: 'exercise-completed', objectId: exerciseId, occurredAt, xp: 10});
}

const attempt = number => ({
    requestId: `attempt-${number}`,
    exerciseId: 'exercise-1',
    contentRevision: 1,
    recordedAt: number,
    status: 'failed-tests',
});
const completedIds = async database => (await database.exerciseProgress.toArray()).map(record => record.exerciseId);

test('two devices end up with the same progress and no double XP', async context => {
    const cloud = createMemoryCloud();
    const phone = createDevice(context);
    const laptop = createDevice(context);
    await complete(phone, 'exercise-1', 200);
    await complete(laptop, 'exercise-1', 100);
    await complete(laptop, 'exercise-2');
    await phone.exerciseProgress.update('exercise-1', {hintsViewed: 2});
    await laptop.exerciseProgress.update('exercise-1', {hintsViewed: 1});

    await syncProgress(phone, cloud, 'alice');
    assert.deepEqual(await syncProgress(laptop, cloud, 'alice'), {localChanged: true});
    assert.deepEqual(await syncProgress(phone, cloud, 'alice'), {localChanged: true});

    for (const device of [phone, laptop]) {
        assert.deepEqual((await completedIds(device)).sort(), ['exercise-1', 'exercise-2']);
        assert.equal((await device.exerciseProgress.get('exercise-1')).hintsViewed, 2);
        const events = await device.achievementEvents.toArray();
        assert.equal(
            events.reduce((total, event) => total + event.xp, 0),
            20,
        );
    }
});

test('nothing is written when nothing changed, except a rare visit mark', async context => {
    const cloud = createMemoryCloud();
    const phone = createDevice(context);
    const laptop = createDevice(context);
    await phone.exerciseAttempts.bulkPut([attempt(2), attempt(1)]);
    // Equally good results with different numbers must not make devices overwrite each other forever.
    const progress = {exerciseId: 'exercise-1', contentRevision: 1, attempts: 1, solutionViewed: false};
    await phone.exerciseProgress.put({...progress, bestResult: {passedTests: 1, totalTests: 2}});
    await laptop.exerciseProgress.put({...progress, bestResult: {passedTests: 2, totalTests: 4}});

    await syncProgress(phone, cloud, 'alice');
    await syncProgress(laptop, cloud, 'alice');
    const saves = cloud.saves;
    await syncProgress(phone, cloud, 'alice');
    await syncProgress(laptop, cloud, 'alice');
    assert.equal(cloud.saves, saves);
    assert.equal(cloud.marks, 0);

    await syncProgress(phone, cloud, 'alice', {now: Date.now() + 31 * day});
    assert.equal(cloud.saves, saves);
    assert.equal(cloud.marks, 1);
});

test('a copy saved in between is merged instead of overwritten', async context => {
    const cloud = createMemoryCloud();
    const phone = createDevice(context);
    const laptop = createDevice(context);
    await complete(phone, 'exercise-1');
    await complete(laptop, 'exercise-2');

    cloud.beforeSave = async () => {
        cloud.beforeSave = null;
        await syncProgress(laptop, cloud, 'alice');
    };
    await syncProgress(phone, cloud, 'alice');

    const saved = await decodeSnapshot(cloud.copy.snapshot);
    assert.deepEqual(saved.exerciseProgress.map(record => record.exerciseId).sort(), ['exercise-1', 'exercise-2']);
});

test('endless conflicts end with an error', async context => {
    const cloud = createMemoryCloud();
    const phone = createDevice(context);
    await complete(phone, 'exercise-1');
    cloud.beforeSave = async () => {
        cloud.copy = {...(cloud.copy ?? {schemaVersion: 1, lastSeenAt: 0}), revision: (cloud.copy?.revision ?? 0) + 1};
        cloud.copy.snapshot = (
            await encodeSnapshot({
                lessonProgress: [],
                exerciseProgress: [],
                exerciseAttempts: [],
                bookmarks: [],
                achievementEvents: [],
                questionReviews: [],
                moduleChecks: [],
                start: [],
            })
        ).snapshot;
    };
    await assert.rejects(syncProgress(phone, cloud, 'alice'), {kind: 'conflict'});
});

test('a removed bookmark stays removed, also after a failed save', async context => {
    const cloud = createMemoryCloud();
    const phone = createDevice(context);
    const laptop = createDevice(context);
    const bookmark = targetId => ({targetType: 'lesson', targetId, createdAt: 1});
    const bookmarks = async device => (await device.bookmarks.toArray()).map(record => record.targetId);
    await phone.bookmarks.bulkPut([bookmark('one'), bookmark('two')]);
    await syncProgress(phone, cloud, 'alice');
    await syncProgress(laptop, cloud, 'alice');

    await phone.bookmarks.delete(['lesson', 'one']);
    await phone.bookmarks.put(bookmark('three'));
    cloud.beforeSave = () => {
        throw new CloudError('offline');
    };
    await assert.rejects(syncProgress(phone, cloud, 'alice'), {kind: 'offline'});
    cloud.beforeSave = null;
    await syncProgress(phone, cloud, 'alice');
    await syncProgress(laptop, cloud, 'alice');

    assert.deepEqual((await bookmarks(phone)).sort(), ['three', 'two']);
    assert.deepEqual((await bookmarks(laptop)).sort(), ['three', 'two']);
});

test('a missing copy is uploaded again and local progress is not erased', async context => {
    const cloud = createMemoryCloud();
    const phone = createDevice(context);
    await complete(phone, 'exercise-1');
    await phone.bookmarks.put({targetType: 'lesson', targetId: 'one', createdAt: 1});
    await syncProgress(phone, cloud, 'alice');
    await cloud.remove();
    await syncProgress(phone, cloud, 'alice');

    assert.deepEqual(await completedIds(phone), ['exercise-1']);
    assert.equal(await phone.bookmarks.count(), 1);
    assert.equal(cloud.copy.revision, 1);
});

test('failures, damaged copies and newer versions leave both sides untouched', async context => {
    const cloud = createMemoryCloud();
    const phone = createDevice(context);
    await complete(phone, 'exercise-1');

    for (const failure of ['offline', 'quota']) {
        cloud.failure = failure;
        await assert.rejects(syncProgress(phone, cloud, 'alice'), {kind: failure});
    }
    cloud.failure = null;

    const damaged = {schemaVersion: 1, revision: 3, lastSeenAt: 0, snapshot: new Uint8Array([1, 2, 3])};
    cloud.copy = damaged;
    await assert.rejects(syncProgress(phone, cloud, 'alice'), {kind: 'damaged'});
    assert.equal(cloud.copy, damaged);

    const newer = {...damaged, schemaVersion: cloudSchemaVersion + 1};
    cloud.copy = newer;
    await assert.rejects(syncProgress(phone, cloud, 'alice'), {kind: 'newer-version'});
    assert.equal(cloud.copy, newer);
    assert.deepEqual(await completedIds(phone), ['exercise-1']);
});

test('reviews travel between devices, and a copy from before them is still read', async context => {
    const cloud = createMemoryCloud();
    const phone = createDevice(context);
    const laptop = createDevice(context);
    await complete(phone, 'exercise-1');
    await syncProgress(phone, cloud, 'alice');
    const {questionReviews, ...old} = await decodeSnapshot(cloud.copy.snapshot);
    assert.deepEqual(questionReviews, []);
    const packed = new Blob([JSON.stringify(old)]).stream().pipeThrough(new CompressionStream('gzip'));
    cloud.copy = {
        ...cloud.copy,
        schemaVersion: 1,
        snapshot: new Uint8Array(await new Response(packed).arrayBuffer()),
    };

    const answer = {questionId: 'cs-q-001', step: 1, reviewedAt: 100};
    await laptop.questionReviews.put(answer);
    await syncProgress(laptop, cloud, 'alice');
    assert.equal(cloud.copy.schemaVersion, cloudSchemaVersion);
    assert.deepEqual(await completedIds(laptop), ['exercise-1']);

    assert.equal((await syncProgress(phone, cloud, 'alice')).localChanged, true);
    assert.deepEqual(await phone.questionReviews.toArray(), [answer]);
});

test('module checks keep their revisions and are marked as a newer copy', async context => {
    const cloud = createMemoryCloud();
    const phone = createDevice(context);
    const laptop = createDevice(context);
    const check = {
        courseId: 'csharp-basic',
        moduleId: 'module-1',
        exerciseId: 'exercise-1',
        exerciseRevision: 1,
        assessmentRevision: 2,
        creditRevision: 3,
        passed: true,
        updatedAt: 100,
    };
    await phone.moduleChecks.put(check);
    await syncProgress(phone, cloud, 'alice');
    await syncProgress(laptop, cloud, 'alice');
    assert.deepEqual(await laptop.moduleChecks.toArray(), [check]);
    // Pages of version 3 do not know the revisions: they must ask for an update, not report damage.
    assert.ok(cloud.copy.schemaVersion > 3);
});

test('code, settings and metadata are never sent', async context => {
    const cloud = createMemoryCloud();
    const phone = createDevice(context);
    await complete(phone, 'exercise-1');
    await phone.drafts.put({exerciseId: 'exercise-1', contentRevision: 1, source: 'SECRET_CODE', updatedAt: 1});
    await phone.settings.put({key: 'private', value: 'SECRET_SETTING'});
    await syncProgress(phone, cloud, 'alice');

    const text = serializeCloudRecords(await decodeSnapshot(cloud.copy.snapshot));
    assert.doesNotMatch(text, /SECRET|drafts|settings|metadata|cloud-sync/);
    assert.equal((await phone.drafts.get('exercise-1')).source, 'SECRET_CODE');
});

test('another account is recognised and can start without the old progress', async context => {
    const phone = createDevice(context);
    const aliceCloud = createMemoryCloud();
    const bobCloud = createMemoryCloud();
    await complete(phone, 'exercise-1');
    assert.equal(await belongsToAnotherAccount(phone, 'alice'), false);
    await syncProgress(phone, aliceCloud, 'alice');
    assert.equal(await belongsToAnotherAccount(phone, 'alice'), false);
    assert.equal(await belongsToAnotherAccount(phone, 'bob'), true);

    await phone.drafts.put({exerciseId: 'exercise-1', contentRevision: 1, source: 'alice code', updatedAt: 1});
    const places = new LessonPlaceRepository(phone);
    await places.save('lesson-1', 'alice-step');
    await phone.settings.put({key: 'other', value: 1});
    await syncProgress(phone, bobCloud, 'bob', {discardLocal: true});
    assert.equal(await places.get('lesson-1'), undefined);
    assert.equal(await phone.settings.count(), 1);
    assert.deepEqual(await completedIds(phone), []);
    assert.equal(await phone.drafts.count(), 0);
    assert.deepEqual((await decodeSnapshot(bobCloud.copy.snapshot)).exerciseProgress, []);
    assert.equal(await belongsToAnotherAccount(phone, 'bob'), false);
});

test('an oversized snapshot drops the oldest attempts only', async () => {
    const records = {
        lessonProgress: [],
        exerciseProgress: [],
        exerciseAttempts: Array.from({length: 400}, (_, index) => ({
            ...attempt(index),
            requestId: crypto.randomUUID(),
        })),
        bookmarks: [{targetType: 'lesson', targetId: 'one', createdAt: 1}],
        questionReviews: [],
        moduleChecks: [],
        start: [],
        achievementEvents: [],
    };
    const {snapshot} = await encodeSnapshot(records, 8_000);
    assert.ok(snapshot.byteLength <= 8_000);
    const decoded = await decodeSnapshot(snapshot);
    assert.equal(decoded.bookmarks.length, 1);
    const kept = decoded.exerciseAttempts.map(record => record.recordedAt);
    assert.ok(kept.length > 0 && kept.length < 400);
    assert.equal(Math.min(...kept), 400 - kept.length);
    await assert.rejects(encodeSnapshot(records, 10), {kind: 'too-large'});
});

test('the known language follows the learner and does not leak to another account', async context => {
    const cloud = createMemoryCloud();
    const phone = createDevice(context);
    const laptop = createDevice(context);
    const answers = {language: 'python', experience: 'other-language'};
    await new StartRepository(phone).save(answers);
    await syncProgress(phone, cloud, 'alice');
    assert.deepEqual(await syncProgress(laptop, cloud, 'alice'), {localChanged: true});
    assert.equal((await new StartRepository(laptop).read()).language, 'python');

    await new Promise(resolve => setTimeout(resolve, 5));
    await new StartRepository(laptop).save({language: 'go'});
    await syncProgress(laptop, cloud, 'alice');
    await syncProgress(phone, cloud, 'alice');
    assert.equal((await new StartRepository(phone).read()).language, 'go');
    const {saves} = cloud;
    await syncProgress(laptop, cloud, 'alice');
    assert.equal(cloud.saves, saves);

    await syncProgress(phone, createMemoryCloud(), 'bob', {discardLocal: true});
    assert.deepEqual(await new StartRepository(phone).read(), {});
});
