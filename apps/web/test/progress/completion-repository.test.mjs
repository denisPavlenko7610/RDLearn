import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {CompletionRepository} from '../../src/infrastructure/progress/completion-repository.ts';

test('records the first successful completion and its XP as one event', async t => {
    const database = new ProgressDatabase(`rdlearn-completion-${crypto.randomUUID()}`);
    const reopened = new ProgressDatabase(database.name);
    t.after(async () => {
        reopened.close();
        await database.delete();
    });
    const completions = new CompletionRepository(database);

    assert.deepEqual(await completions.completeExercise('cs-ex-001', 1, 'medium', 1000), {
        newlyCompleted: true,
        awardedXp: 20,
    });
    database.close();

    assert.deepEqual(await reopened.exerciseProgress.get('cs-ex-001'), {
        exerciseId: 'cs-ex-001',
        contentRevision: 1,
        attempts: 0,
        solutionViewed: false,
        completedAt: 1000,
        completedRevision: 1,
        completionSource: 'checked',
    });
    assert.deepEqual(await reopened.achievementEvents.get(['exercise-completed', 'cs-ex-001']), {
        type: 'exercise-completed',
        objectId: 'cs-ex-001',
        occurredAt: 1000,
        xp: 20,
    });
});

test('a failed progress write rolls back the XP event', async t => {
    const database = new ProgressDatabase(`rdlearn-completion-rollback-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    const completions = new CompletionRepository(database);
    database.exerciseProgress.hook('creating', () => {
        throw new Error('Progress unavailable');
    });

    await assert.rejects(completions.completeExercise('cs-ex-001', 1, 'easy', 1000), /Progress unavailable/);
    assert.equal(await database.exerciseProgress.get('cs-ex-001'), undefined);
    assert.equal(await database.achievementEvents.get(['exercise-completed', 'cs-ex-001']), undefined);
});

test('refreshes completion revision without awarding XP again', async t => {
    const database = new ProgressDatabase(`rdlearn-completion-revision-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    const completions = new CompletionRepository(database);

    await completions.completeExercise('cs-ex-001', 1, 'easy', 1000);
    assert.deepEqual(await completions.completeExercise('cs-ex-001', 2, 'easy', 2000), {
        newlyCompleted: false,
        awardedXp: 0,
    });

    assert.deepEqual(await database.exerciseProgress.get('cs-ex-001'), {
        exerciseId: 'cs-ex-001',
        contentRevision: 2,
        attempts: 0,
        solutionViewed: false,
        completedAt: 1000,
        completedRevision: 2,
        completionSource: 'checked',
    });
    assert.equal(await database.achievementEvents.count(), 1);
});

test('concurrent completion attempts award XP once across two database connections', async t => {
    const database = new ProgressDatabase(`rdlearn-completion-concurrent-${crypto.randomUUID()}`);
    const secondConnection = new ProgressDatabase(database.name);
    t.after(async () => {
        secondConnection.close();
        await database.delete();
    });
    await database.open();
    await secondConnection.open();
    const first = new CompletionRepository(database);
    const second = new CompletionRepository(secondConnection);

    const results = await Promise.all([
        first.completeExercise('cs-ex-001', 1, 'hard', 1000),
        second.completeExercise('cs-ex-001', 1, 'hard', 2000),
    ]);

    assert.equal(results.filter(result => result.awardedXp > 0).length, 1);
    assert.equal(
        results.reduce((total, result) => total + result.awardedXp, 0),
        40,
    );
    assert.equal((await database.exerciseProgress.get('cs-ex-001'))?.completedAt, 1000);
    assert.equal((await database.achievementEvents.get(['exercise-completed', 'cs-ex-001']))?.xp, 40);
});
