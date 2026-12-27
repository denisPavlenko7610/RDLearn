import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {ExerciseProgressRepository} from '../../src/infrastructure/progress/exercise-progress-repository.ts';

const exerciseId = 'cs-ex-001';

test('persists solution views without losing progress or regressing the content revision', async t => {
    const database = new ProgressDatabase(`rdlearn-solution-viewed-${crypto.randomUUID()}`);
    const reopened = new ProgressDatabase(database.name);
    t.after(async () => {
        reopened.close();
        await database.delete();
    });
    const repository = new ExerciseProgressRepository(database);
    const existing = {
        exerciseId,
        contentRevision: 1,
        attempts: 4,
        solutionViewed: false,
        completedAt: 1000,
        completionSource: 'checked',
        bestResult: {passedTests: 2, totalTests: 2},
    };
    await database.exerciseProgress.add(existing);

    await repository.markSolutionViewed(exerciseId, 2);
    await repository.markSolutionViewed(exerciseId, 1);
    database.close();

    assert.deepEqual(await new ExerciseProgressRepository(reopened).get(exerciseId), {
        ...existing,
        contentRevision: 2,
        completedRevision: 1,
        solutionViewed: true,
    });
});

test('persists the highest number of viewed hints without losing progress or regressing the revision', async t => {
    const database = new ProgressDatabase(`rdlearn-hints-viewed-${crypto.randomUUID()}`);
    const reopened = new ProgressDatabase(database.name);
    t.after(async () => {
        reopened.close();
        await database.delete();
    });
    const repository = new ExerciseProgressRepository(database);
    await repository.markHintsViewed(exerciseId, 2, 1);
    await repository.markHintsViewed(exerciseId, 2, 2);
    await repository.recordAttempt({
        requestId: 'attempt-after-hints',
        exerciseId,
        contentRevision: 2,
        recordedAt: 100,
        status: 'timeout',
    });
    await repository.markHintsViewed(exerciseId, 1, 1);
    database.close();

    assert.deepEqual(await new ExerciseProgressRepository(reopened).get(exerciseId), {
        exerciseId,
        contentRevision: 2,
        attempts: 1,
        solutionViewed: false,
        hintsViewed: 2,
    });
});

test('preserves the completion revision when a later attempt updates the activity revision', async t => {
    const database = new ProgressDatabase(`rdlearn-completion-revision-${crypto.randomUUID()}`);
    t.after(() => database.delete());

    const repository = new ExerciseProgressRepository(database);
    await database.exerciseProgress.add({
        exerciseId,
        contentRevision: 1,
        attempts: 1,
        solutionViewed: false,
        completedAt: 1000,
        completionSource: 'checked',
    });

    await repository.recordAttempt({
        requestId: 'failed-v2',
        exerciseId,
        contentRevision: 2,
        recordedAt: 2000,
        status: 'compile-error',
    });

    assert.deepEqual(await repository.get(exerciseId), {
        exerciseId,
        contentRevision: 2,
        attempts: 2,
        solutionViewed: false,
        completedAt: 1000,
        completedRevision: 1,
        completionSource: 'checked',
    });
});

test('creates exercise progress when a solution is viewed before an attempt', async t => {
    const database = new ProgressDatabase(`rdlearn-solution-first-view-${crypto.randomUUID()}`);
    t.after(() => database.delete());

    const repository = new ExerciseProgressRepository(database);
    assert.deepEqual(await repository.markSolutionViewed(exerciseId, 1), {
        exerciseId,
        contentRevision: 1,
        attempts: 0,
        solutionViewed: true,
    });
});

test('persists attempts by exercise, keeping the best test result after reopening', async t => {
    const database = new ProgressDatabase(`rdlearn-attempts-${crypto.randomUUID()}`);
    const reopened = new ProgressDatabase(database.name);
    t.after(async () => {
        reopened.close();
        await database.delete();
    });

    const repository = new ExerciseProgressRepository(database);
    assert.equal(await repository.get(exerciseId), undefined);
    const partial = {
        requestId: 'first',
        exerciseId,
        contentRevision: 1,
        recordedAt: 1000,
        status: 'failed-tests',
        testResult: {passedTests: 2, totalTests: 3},
    };
    const success = {
        requestId: 'second',
        exerciseId,
        contentRevision: 2,
        recordedAt: 2000,
        status: 'passed',
        testResult: {passedTests: 1, totalTests: 1},
    };
    const failure = {
        requestId: 'third',
        exerciseId,
        contentRevision: 1,
        recordedAt: 3000,
        status: 'compile-error',
    };
    await repository.recordAttempt(success);
    await repository.recordAttempt({...partial, source: 'private draft'});
    await repository.recordAttempt(failure);
    await repository.recordAttempt({...failure, requestId: 'other', exerciseId: 'cs-ex-002'});
    database.close();

    const persisted = new ExerciseProgressRepository(reopened);
    assert.deepEqual(await persisted.listAttempts(exerciseId), [partial, success, failure]);
    assert.deepEqual(await persisted.get(exerciseId), {
        exerciseId,
        contentRevision: 2,
        attempts: 3,
        solutionViewed: false,
        bestResult: success.testResult,
    });
});

test('counts a repeated request once across two connections', async t => {
    const database = new ProgressDatabase(`rdlearn-attempts-concurrent-${crypto.randomUUID()}`);
    const secondConnection = new ProgressDatabase(database.name);
    t.after(async () => {
        secondConnection.close();
        await database.delete();
    });
    await database.open();
    await secondConnection.open();

    const repository = new ExerciseProgressRepository(database);
    const otherRepository = new ExerciseProgressRepository(secondConnection);
    const attempt = {
        requestId: 'same-request',
        exerciseId,
        contentRevision: 1,
        recordedAt: 1000,
        status: 'timeout',
    };
    const distinct = {...attempt, requestId: 'next-request', recordedAt: 2000};
    await Promise.all([
        repository.recordAttempt(attempt),
        otherRepository.recordAttempt(attempt),
        otherRepository.recordAttempt(distinct),
    ]);
    await repository.recordAttempt({...attempt, recordedAt: 3000});

    assert.deepEqual(await repository.listAttempts(exerciseId), [attempt, distinct]);
    assert.equal((await repository.get(exerciseId))?.attempts, 2);
});

test('rejects inconsistent test counts and rolls back an attempt if its summary cannot be written', async t => {
    const database = new ProgressDatabase(`rdlearn-attempts-rollback-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    const repository = new ExerciseProgressRepository(database);
    const attempt = {
        requestId: 'first',
        exerciseId,
        contentRevision: 1,
        recordedAt: 1000,
        status: 'passed',
    };
    await assert.rejects(
        repository.recordAttempt({...attempt, testResult: {passedTests: 1, totalTests: 2}}),
        RangeError,
    );

    database.exerciseProgress.hook('creating', () => {
        throw new Error('Summary unavailable');
    });
    await assert.rejects(
        repository.recordAttempt({...attempt, testResult: {passedTests: 2, totalTests: 2}}),
        /Summary unavailable/,
    );
    assert.deepEqual(await repository.listAttempts(exerciseId), []);
    assert.equal(await repository.get(exerciseId), undefined);
});

test('upgrades a version 1 database and preserves existing records when a new attempt arrives', async t => {
    const name = `rdlearn-attempts-upgrade-${crypto.randomUUID()}`;
    const legacy = new Dexie(name);
    const current = new ProgressDatabase(name);
    t.after(async () => {
        legacy.close();
        await current.delete();
    });
    legacy.version(1).stores({
        lessonProgress: 'lessonId, lastOpenedAt',
        exerciseProgress: 'exerciseId, completedAt',
        drafts: 'exerciseId, updatedAt',
        bookmarks: '[targetType+targetId], createdAt',
        settings: 'key',
        achievementEvents: '[type+objectId], occurredAt',
        metadata: 'key',
    });
    const existing = {
        exerciseId,
        contentRevision: 1,
        attempts: 4,
        solutionViewed: true,
        completedAt: 1000,
        completionSource: 'checked',
        bestResult: {passedTests: 2, totalTests: 2},
    };
    const lesson = {lessonId: 'cs-lesson-001', contentRevision: 1, lastOpenedAt: 1000};
    const draft = {exerciseId, contentRevision: 1, source: 'class Solution {}', updatedAt: 1000};
    const bookmark = {targetType: 'exercise', targetId: exerciseId, createdAt: 1000};
    const setting = {key: 'theme', value: 'dark'};
    const achievement = {type: 'exercise-completed', objectId: exerciseId, occurredAt: 1000, xp: 10};
    const metadata = {key: 'last-migration-check', value: 1};
    await Promise.all([
        legacy.table('lessonProgress').add(lesson),
        legacy.table('exerciseProgress').add(existing),
        legacy.table('drafts').add(draft),
        legacy.table('bookmarks').add(bookmark),
        legacy.table('settings').add(setting),
        legacy.table('achievementEvents').add(achievement),
        legacy.table('metadata').add(metadata),
    ]);
    legacy.close();

    const repository = new ExerciseProgressRepository(current);
    assert.deepEqual(await repository.get(exerciseId), existing);
    assert.deepEqual(await repository.listAttempts(exerciseId), []);
    assert.deepEqual(await current.lessonProgress.get(lesson.lessonId), lesson);
    assert.deepEqual(await current.drafts.get(exerciseId), draft);
    assert.deepEqual(await current.bookmarks.get(['exercise', exerciseId]), bookmark);
    assert.deepEqual(await current.settings.get(setting.key), setting);
    assert.deepEqual(await current.achievementEvents.get([achievement.type, achievement.objectId]), achievement);
    assert.deepEqual(await current.metadata.get(metadata.key), metadata);
    await repository.recordAttempt({
        requestId: 'new-request',
        exerciseId,
        contentRevision: 2,
        recordedAt: 2000,
        status: 'runtime-error',
    });
    assert.deepEqual(await repository.get(exerciseId), {
        ...existing,
        contentRevision: 2,
        attempts: 5,
        completedRevision: 1,
    });
});
