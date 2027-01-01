import type {ExerciseDifficulty} from '../../infrastructure/progress/completion-repository';
import type {LivePageKind} from '../../../../../packages/live-page/kinds.ts';
import type {ConsoleOutputTest, RunnerLanguage} from '../../../../../packages/runner-protocol/protocol.ts';
import type {AchievementModule} from '../../infrastructure/progress/achievement-repository';
import type {TerminalSetup} from '../../practice/terminal/shell';
import type {CompanionMood, CompanionName, CompanionStoryLine} from '../story/companion-talk';

export type ExerciseLanguage = RunnerLanguage | 'shell' | LivePageKind;

export interface PreviewExerciseLink {
    id: string;
    title: string;
    revision: number;
    language: ExerciseLanguage;
    difficulty: ExerciseDifficulty;
    /** Extra exercises never hold the learner back. */
    optional?: boolean;
    /** Stable idea shared by language and level variants. */
    programId?: string;
    /** The character who asked for this program. */
    requestedBy?: StorySpeaker;
}

export type StorySpeaker = CompanionName;

export interface StoryLine {
    speaker: StorySpeaker;
    mood: CompanionMood;
    text: string;
}

export type CompletionSceneEntry = StoryLine | {action: string};

/** A small program for a character. The same `programId` comes back in other languages and levels. */
export interface ProgramRequest extends StoryLine {
    programId: string;
    /** Said once the program works. */
    after: Omit<StoryLine, 'speaker'>;
    /** Said when the learner solves it once more. */
    again: Omit<StoryLine, 'speaker'>;
}

export interface LessonStory {
    speaker: StorySpeaker;
    mood: CompanionMood;
    /** Two optional stories that give the companion a topic for this lesson. */
    lines?: CompanionStoryLine[];
    /** Said once, when the lesson is completed. */
    after?: StoryLine;
}

export interface ContentLink {
    title: string;
    href: string;
}

export interface PreviewModule extends AchievementModule {
    title: string;
    completion?: {story: string; skills: string[]; scene?: CompletionSceneEntry[]};
    nextModule: ContentLink & {kind: 'module' | 'course'};
}

export interface PreviewExercise extends PreviewExerciseLink {
    schemaVersion: 1;
    kind?: 'ConsoleOutput' | 'VisualSimulation' | 'Terminal' | 'WebPage';
    /** Statements that create the tables of an SQL exercise. */
    database?: string;
    inputMode?: 'replay';
    grid?: string[];
    courseId: string;
    lessonSlug: string;
    revision: number;
    /** One line about why the exercise is worth doing. */
    purpose?: string;
    request?: ProgramRequest;
    statement: string;
    starterCode: string;
    /** For a terminal and a web page the tests are goals; see `terminal` and `PageGoal`. */
    tests: ({
        id: string;
        expectedStdout?: string;
        grid?: string[];
    } & Omit<ConsoleOutputTest, 'name' | 'expectedStdout'>)[];
    /** The pretend computer of a `Terminal` exercise. */
    terminal?: TerminalSetup;
    hints: string[];
    explanation?: string;
    /** The same exercise in other languages. */
    languages?: Partial<Record<RunnerLanguage, ExerciseVersion>>;
    module: PreviewModule;
    lesson: {
        id: string;
        revision: number;
        /** Only the required ones: programs for characters do not hold back the lesson. */
        exercises: AchievementModule['exercises'];
        requests?: {id: string; title: string; speaker: StorySpeaker}[];
        storyLines?: CompanionStoryLine[];
        after?: StoryLine;
    };
    next?: ContentLink & {kind: 'exercise' | 'lesson' | 'course'};
}

export type ExerciseVersion = Pick<PreviewExercise, 'statement' | 'starterCode' | 'tests' | 'hints' | 'explanation'>;

export interface LessonPreview {
    schemaVersion: 1;
    course: {id: string; title: string};
    module?: {id: string; title: string};
    position?: number;
    lessonCount?: number;
    minutes?: number;
    previous?: ContentLink;
    next?: ContentLink;
    id: string;
    slug: string;
    /** Number of the topic in the course, such as "2.3". */
    number?: string;
    revision: number;
    title: string;
    status: string;
    markdown: string;
    /** Language of `markdown`; present only when the lesson has other languages. */
    language?: RunnerLanguage;
    /** The same lesson with the code of other languages. */
    languages?: Partial<Record<RunnerLanguage, string>>;
    story?: LessonStory;
    exercises: PreviewExerciseLink[];
    relatedLessons?: ContentLink[];
    /** A topic that explains why; voluntary and outside the progress. */
    deeper?: ContentLink & {question: string};
    /** Lessons that lead here, to offer the way back. */
    sources?: (ContentLink & {id: string})[];
    articles?: ContentLink[];
}

export interface CoursePreview {
    id: string;
    title: string;
    description: string;
    availability: 'available' | 'preview' | 'in-preparation';
    /** Published lessons; the catalog counts the finished ones. */
    lessonIds?: string[];
}

/** A construct the learner already knows; `code` marks the places to fill as `${1:text}`. */
export interface CodeSnippet {
    id: string;
    title: string;
    lessonId: string;
    code: string;
}

export interface CoursePackage extends CoursePreview {
    schemaVersion: 1;
    creditRevision?: number;
    assessmentRevision?: number;
    /** Languages of the examples and exercises, when there is a choice. */
    languages?: RunnerLanguage[];
    /** What the learner is able to build in the end. */
    outcome?: string;
    prerequisites?: string[];
    /** The same subject one step harder; absent on the last ready level. */
    nextLevel?: {title: string; lessonTitle: string; href: string};
    modules: {
        id: string;
        title: string;
        description?: string;
        completion?: PreviewModule['completion'];
        /** No lesson of the module is ready, so `lessons` is empty. */
        comingSoon?: boolean;
        /** Some lessons of the module are still being written. */
        moreSoon?: boolean;
        lessons: {
            id: string;
            slug: string;
            /** Number of the topic in the course, such as "2.3". */
            number?: string;
            title: string;
            /** One concrete action the learner can do after the lesson. */
            canDo?: string;
            after?: StoryLine;
            minutes?: number;
            exercises: PreviewExerciseLink[];
            /** Questions of the lesson that come back for review. */
            questionIds?: string[];
        }[];
    }[];
    snippets: CodeSnippet[];
}

/** The course for newcomers. It belongs to no subject and no direction. */
export const introductionCourseId = 'programming-intro';

export function firstLessonPath(course: CoursePackage): string {
    const lesson = course.modules.flatMap(module => module.lessons)[0];
    return lesson ? lessonPath(course.id, lesson.slug) : '/learn/' + course.id;
}

export interface TrackPreview {
    id: string;
    title: string;
    description?: string;
    /** Terms shown before the road map. */
    notice?: string;
    /** For a person who has never written code. */
    start?: boolean;
    category?: 'web' | 'games' | 'mobile' | 'data' | 'systems' | 'operations' | 'career';
    choices?: TrackChoice[];
    courseIds: string[];
    lessonIds: string[];
    courses?: TrackCourse[];
}

export interface TrackCourse {
    courseId: string;
    required: boolean;
    /** The options that lead through this course; without them everybody takes it. */
    branch?: string | string[];
    level?: 'junior' | 'middle' | 'senior';
    moduleLevels?: Record<'junior' | 'middle', number[]>;
    prerequisiteCourseIds: string[];
    title: string;
    hasPackage: boolean;
}

/** A fork of the road: the learner takes one of the options, such as React or Vue. */
export interface TrackChoice {
    id: string;
    title: string;
    description: string;
    options: {id: string; title: string}[];
}

/** A course that is still to be written. */
export interface PlannedCourse {
    id: string;
    title: string;
    description?: string;
    category?: string;
}

export interface CourseManifest {
    schemaVersion: 1;
    courses: CoursePreview[];
    tracks?: TrackPreview[];
    ladders?: LevelLadder[];
    planned?: PlannedCourse[];
}

/** One subject as levels of growing difficulty, see content/levels.json. */
export interface PreviewLevel {
    title: string;
    description: string;
    /** A level without a course is still being written. */
    courseId?: string;
    /** Only these modules of the course belong to the level; without them the whole course does. */
    modules?: string[];
    topics?: string[];
    lessonIds?: string[];
}

/** One technology and its levels. */
export interface LevelLadder {
    id: string;
    title: string;
    category: string;
    description: string;
    levels: PreviewLevel[];
}

export interface PracticeManifest {
    schemaVersion: 1;
    exercises: PreviewExerciseLink[];
}

export function lessonPath(courseId: string, slug: string): string {
    return '/learn/' + courseId + '/' + slug;
}

export function exercisePath(exercise: PreviewExerciseLink): string {
    return '/practice/' + exercise.id;
}
