import assert from 'node:assert/strict';
import {test} from 'node:test';
import {summarizeProgress} from '../../src/learning/progress/progress-summary.ts';

test('summarizes an empty local database without inventing progress', () => {
    assert.deepEqual(summarizeProgress([], [], []), {
        totalXp: 0,
        level: 1,
        openedLessons: 0,
        completedLessons: 0,
        successfulExercises: 0,
        attempts: 0,
        earnedAchievements: [],
    });
});

test('calculates XP, level and activity from persisted records', () => {
    const summary = summarizeProgress(
        [
            {lessonId: 'lesson-1', contentRevision: 1, lastOpenedAt: 10, completedAt: 20},
            {lessonId: 'lesson-2', contentRevision: 1, lastOpenedAt: 30},
        ],
        [
            {requestId: 'attempt-1', exerciseId: 'exercise-1', contentRevision: 1, recordedAt: 10, status: 'failed-tests'},
            {requestId: 'attempt-2', exerciseId: 'exercise-1', contentRevision: 1, recordedAt: 20, status: 'passed'},
        ],
        [
            {type: 'exercise-completed', objectId: 'exercise-1', occurredAt: 20, xp: 100},
            {type: 'exercise-completed', objectId: 'exercise-1', occurredAt: 20, xp: 25},
            {type: 'achievement-earned', objectId: 'first-solution', occurredAt: 20},
            {type: 'unknown', objectId: 'ignored', occurredAt: 30, xp: Number.NaN},
        ],
    );

    assert.equal(summary.totalXp, 125);
    assert.equal(summary.level, 2);
    assert.equal(summary.openedLessons, 2);
    assert.equal(summary.completedLessons, 1);
    assert.equal(summary.successfulExercises, 1);
    assert.equal(summary.attempts, 2);
    assert.deepEqual(summary.earnedAchievements, [
        {
            id: 'first-solution',
            title: 'Первое решение',
            description: 'Успешно пройди проверку задания.',
            occurredAt: 20,
        },
    ]);
});

test('orders earned achievements chronologically and ignores unknown achievement IDs', () => {
    const summary = summarizeProgress(
        [],
        [],
        [
            {type: 'achievement-earned', objectId: 'ten-solutions', occurredAt: 20},
            {type: 'achievement-earned', objectId: 'first-launch', occurredAt: 10},
            {type: 'achievement-earned', objectId: 'not-an-achievement', occurredAt: 5},
        ],
    );

    assert.deepEqual(
        summary.earnedAchievements.map(achievement => achievement.id),
        ['first-launch', 'ten-solutions'],
    );
});