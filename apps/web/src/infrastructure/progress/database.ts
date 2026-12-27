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
    hintsViewed?: number;
    completedAt?: number;
    completedRevision?: number;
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

export type BookmarkTargetType = 'lesson' | 'exercise' | 'article';

export interface Bookmark {
    targetType: BookmarkTargetType;
    targetId: string;
    createdAt: number;
}

export interface AchievementEvent {
    type: string;
    objectId: string;
    occurredAt: number;
    xp?: number;
}

/** The last review of a lesson question. The day of the next one is calculated, never stored. */
export interface QuestionReview {
    questionId: string;
    /** Repetitions remembered in a row; 0 after a mistake. */
    step: number;
    reviewedAt: number;
}

/** The module check: its questions of a module were answered. It counts together with the solved `exerciseId`. */
export interface ModuleCheck {
    courseId: string;
    assessmentRevision?: number;
    creditRevision?: number;
    moduleId: string;
    exerciseId: string;
    exerciseRevision: number;
    /** False after the learner removed the mark; the record stays so a sync does not bring it back. */
    passed: boolean;
    updatedAt: number;
}

export interface ProgressExport {
    schemaVersion: 1;
    exportedAt: string;
    records: {
        lessonProgress: LessonProgress[];
        exerciseProgress: ExerciseProgress[];
        exerciseAttempts: ExerciseAttempt[];
        drafts: Draft[];
        bookmarks: Bookmark[];
        settings: KeyValueRecord[];
        achievementEvents: AchievementEvent[];
        metadata: KeyValueRecord[];
        questionReviews: QuestionReview[];
        moduleChecks: ModuleCheck[];
    };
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
    declare questionReviews: Table<QuestionReview, QuestionReview['questionId']>;
    declare moduleChecks: Table<ModuleCheck, [ModuleCheck['courseId'], ModuleCheck['moduleId']]>;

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
        this.version(3).stores({
            questionReviews: 'questionId',
        });
        this.version(4).stores({
            moduleChecks: '[courseId+moduleId]',
        });
    }
}
