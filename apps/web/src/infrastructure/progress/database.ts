import Dexie, {type Table} from 'dexie';

export interface LessonProgress {
    lessonId: string;
    contentRevision: number;
    lastOpenedAt: number;
    completedAt?: number;
}

export interface ExerciseTestResult {
    passedTests: number;
    totalTests: number;
}

export interface ExerciseProgress {
    exerciseId: string;
    contentRevision: number;
    attempts: number;
    solutionViewed: boolean;
    completedAt?: number;
    completionSource?: 'checked' | 'manual';
    bestResult?: ExerciseTestResult;
}

export interface ExerciseAttempt {
    requestId: string;
    exerciseId: string;
    contentRevision: number;
    recordedAt: number;
    status: 'passed' | 'failed-tests' | 'compile-error' | 'runtime-error' | 'timeout';
    testResult?: ExerciseTestResult;
}

export interface Draft {
    exerciseId: string;
    contentRevision: number;
    source: string;
    updatedAt: number;
}

interface Bookmark {
    targetType: 'lesson' | 'exercise' | 'article';
    targetId: string;
    createdAt: number;
}

interface AchievementEvent {
    type: string;
    objectId: string;
    occurredAt: number;
    xp?: number;
}

interface KeyValueRecord {
    key: string;
    value: unknown;
}

export class ProgressDatabase extends Dexie {
    declare lessonProgress: Table<LessonProgress, LessonProgress['lessonId']>;
    declare exerciseProgress: Table<ExerciseProgress, ExerciseProgress['exerciseId']>;
    declare exerciseAttempts: Table<ExerciseAttempt, ExerciseAttempt['requestId']>;
    declare drafts: Table<Draft, Draft['exerciseId']>;
    declare bookmarks: Table<Bookmark, [Bookmark['targetType'], Bookmark['targetId']]>;
    declare settings: Table<KeyValueRecord, KeyValueRecord['key']>;
    declare achievementEvents: Table<AchievementEvent, [AchievementEvent['type'], AchievementEvent['objectId']]>;
    declare metadata: Table<KeyValueRecord, KeyValueRecord['key']>;

    constructor(name = 'rdlearn-progress') {
        super(name);
        this.version(1).stores({
            lessonProgress: 'lessonId, lastOpenedAt',
            exerciseProgress: 'exerciseId, completedAt',
            drafts: 'exerciseId, updatedAt',
            bookmarks: '[targetType+targetId], createdAt',
            settings: 'key',
            achievementEvents: '[type+objectId], occurredAt',
            metadata: 'key',
        });
        this.version(2).stores({
            exerciseAttempts: 'requestId, exerciseId',
        });
    }
}
