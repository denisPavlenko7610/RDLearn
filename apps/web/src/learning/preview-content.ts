import type {ExerciseDifficulty} from '../infrastructure/progress/completion-repository';
import type {InputReplacement} from './language-runner';
import type {AchievementModule} from '../infrastructure/progress/achievement-repository';

export type ExerciseLanguage = 'csharp' | 'python' | 'javascript' | 'typescript';

export interface PreviewExerciseLink {
    id: string;
    title: string;
    revision: number;
    language: ExerciseLanguage;
    difficulty: ExerciseDifficulty;
    /** Extra exercises never hold the learner back. */
    optional?: boolean;
}

export interface ContentLink {
    title: string;
    href: string;
}

export interface PreviewExercise extends PreviewExerciseLink {
    schemaVersion: 1;
    courseId: string;
    lessonSlug: string;
    revision: number;
    statement: string;
    starterCode: string;
    tests: {id: string; expectedStdout: string; replace?: InputReplacement[]}[];
    hints: string[];
    solution: string;
    module: AchievementModule;
    lesson: {id: string; revision: number; exercises: AchievementModule['exercises']};
    next?: ContentLink & {kind: 'exercise' | 'lesson' | 'course'};
}

export interface LessonPreview {
    schemaVersion: 1;
    course: {id: string; title: string};
    module?: {id: string; title: string};
    position?: number;
    lessonCount?: number;
    previous?: ContentLink;
    next?: ContentLink;
    id: string;
    slug: string;
    revision: number;
    title: string;
    status: string;
    markdown: string;
    exercises: PreviewExerciseLink[];
    articles?: ContentLink[];
}

export interface CoursePreview {
    id: string;
    title: string;
    description: string;
    availability: 'available' | 'preview' | 'in-preparation';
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
    prerequisites?: string[];
    modules: {
        id: string;
        title: string;
        lessons: {id: string; slug: string; title: string; minutes?: number; exercises: PreviewExerciseLink[]}[];
    }[];
    snippets: CodeSnippet[];
}

export interface CourseManifest {
    schemaVersion: 1;
    courses: CoursePreview[];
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
