import {achievementIds, type AchievementId} from '../../infrastructure/progress/achievement-repository.ts';
import {messages} from '../../locales/index.ts';
import type {AchievementEvent, ExerciseAttempt, LessonProgress} from '../../infrastructure/progress/database';

export interface EarnedAchievementSummary {
    id: AchievementId;
    title: string;
    description: string;
    occurredAt: number;
}

export interface ProgressSummary {
    totalXp: number;
    level: number;
    openedLessons: number;
    completedLessons: number;
    successfulExercises: number;
    attempts: number;
    earnedAchievements: EarnedAchievementSummary[];
}

export function summarizeProgress(
    lessonProgress: LessonProgress[],
    exerciseAttempts: ExerciseAttempt[],
    achievementEvents: AchievementEvent[],
): ProgressSummary {
    const totalXp = achievementEvents.reduce(
        (total, event) => total + (typeof event.xp === 'number' && Number.isFinite(event.xp) ? event.xp : 0),
        0,
    );
    const successfulExercises = new Set(
        achievementEvents.filter(event => event.type === 'exercise-completed').map(event => event.objectId),
    );
    const earnedAchievements = achievementEvents
        .filter(
            (event): event is AchievementEvent & {objectId: AchievementId} =>
                event.type === 'achievement-earned' && achievementIds.includes(event.objectId as AchievementId),
        )
        .map(event => ({
            id: event.objectId,
            ...messages.achievements[event.objectId],
            occurredAt: event.occurredAt,
        }))
        .sort((left, right) => left.occurredAt - right.occurredAt || left.id.localeCompare(right.id));

    return {
        totalXp,
        level: Math.floor(totalXp / 100) + 1,
        openedLessons: lessonProgress.length,
        completedLessons: lessonProgress.filter(lesson => lesson.completedAt !== undefined).length,
        successfulExercises: successfulExercises.size,
        attempts: exerciseAttempts.length,
        earnedAchievements,
    };
}
