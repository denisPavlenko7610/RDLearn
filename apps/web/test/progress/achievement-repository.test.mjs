import assert from 'node:assert/strict';
import {test} from 'node:test';
import 'fake-indexeddb/auto';
import {AchievementRepository} from '../../src/infrastructure/progress/achievement-repository.ts';
import {CompletionRepository} from '../../src/infrastructure/progress/completion-repository.ts';
import {ProgressDatabase} from '../../src/infrastructure/progress/database.ts';
import {ExerciseProgressRepository} from '../../src/infrastructure/progress/exercise-progress-repository.ts';

test('awards the first-launch achievement once and lists earned achievements deterministically', async t => {
    const database = new ProgressDatabase(`rdlearn-achievement-launch-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    const achievements = new AchievementRepository(database);

    assert.deepEqual(await achievements.recordFirstLaunch(1000), ['first-launch']);
    assert.deepEqual(await achievements.recordFirstLaunch(2000), []);
    assert.deepEqual(
        (await achievements.listEarned()).map(({id, occurredAt}) => ({id, occurredAt})),
        [{id: 'first-launch', occurredAt: 1000}],
    );
});

test('awards first solution and solution-after-error only for a checked completion', async t => {
    const database = new ProgressDatabase(`rdlearn-achievement-error-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    const achievements = new AchievementRepository(database);
    const completions = new CompletionRepository(database);
    const module = {id: 'module-1', exercises: []};

    await completions.completeExercise('exercise-1', 1, 'easy', 1000);
    assert.deepEqual(await achievements.recordSuccessfulCheck('exercise-1', true, module, 1000), [
        'first-solution',
        'solution-after-error',
    ]);
    assert.deepEqual(await achievements.recordSuccessfulCheck('exercise-1', true, module, 2000), []);
    assert.deepEqual(await database.achievementEvents.get(['achievement-earned', 'solution-after-error']), {
        type: 'achievement-earned',
        objectId: 'solution-after-error',
        occurredAt: 1000,
    });
});

test('awards ten-solutions after ten distinct checked exercises', async t => {
    const database = new ProgressDatabase(`rdlearn-achievement-ten-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    const achievements = new AchievementRepository(database);
    const completions = new CompletionRepository(database);
    const module = {id: 'empty-module', exercises: []};

    for (let index = 1; index <= 10; index++) {
        const exerciseId = `exercise-${index}`;
        await completions.completeExercise(exerciseId, 1, 'easy', index * 1000);
        const earned = await achievements.recordSuccessfulCheck(exerciseId, false, module, index * 1000);
        assert.equal(earned.includes('ten-solutions'), index === 10);
    }

    assert.equal((await achievements.listEarned()).filter(({id}) => id === 'ten-solutions').length, 1);
});

test('awards first-module only after all published exercises are checked at their current revisions', async t => {
    const database = new ProgressDatabase(`rdlearn-achievement-module-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    const achievements = new AchievementRepository(database);
    const completions = new CompletionRepository(database);
    const module = {
        id: 'module-1',
        exercises: [
            {id: 'exercise-1', revision: 2},
            {id: 'exercise-2', revision: 1},
        ],
    };

    await completions.completeExercise('exercise-1', 1, 'easy', 1000);
    await completions.completeExercise('exercise-2', 1, 'easy', 2000);
    assert.deepEqual(await achievements.recordSuccessfulCheck('exercise-2', false, module, 2000), ['first-solution']);

    await new ExerciseProgressRepository(database).recordAttempt({
        requestId: 'exercise-1-v2',
        exerciseId: 'exercise-1',
        contentRevision: 2,
        recordedAt: 3000,
        status: 'passed',
        testResult: {passedTests: 1, totalTests: 1},
    });
    await completions.completeExercise('exercise-1', 2, 'easy', 3000);
    assert.deepEqual(await achievements.recordSuccessfulCheck('exercise-1', false, module, 3000), ['first-module']);
});

test('does not count manual completion toward first-module achievement', async t => {
    const database = new ProgressDatabase(`rdlearn-achievement-manual-${crypto.randomUUID()}`);
    t.after(() => database.delete());
    const achievements = new AchievementRepository(database);
    const completions = new CompletionRepository(database);

    await completions.completeExercise('checked-exercise', 1, 'easy', 1000);
    await database.exerciseProgress.put({
        exerciseId: 'manual-exercise',
        contentRevision: 1,
        attempts: 0,
        solutionViewed: false,
        completedAt: 1000,
        completedRevision: 1,
        completionSource: 'manual',
    });

    assert.deepEqual(
        await achievements.recordSuccessfulCheck(
            'checked-exercise',
            false,
            {
                id: 'module-1',
                exercises: [
                    {id: 'checked-exercise', revision: 1},
                    {id: 'manual-exercise', revision: 1},
                ],
            },
            1000,
        ),
        ['first-solution'],
    );
});
