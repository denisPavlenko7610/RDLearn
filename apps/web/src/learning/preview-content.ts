import type {ExerciseDifficulty} from '../infrastructure/progress/completion-repository';

export interface ExerciseLink {id: string; title: string}
export interface PreviewExercise extends ExerciseLink {
    courseId: string;
    lessonSlug: string;
    revision: number;
    statement: string;
    starterCode: string;
    tests: {id: string; expectedStdout: string}[];
    hints: string[];
    difficulty: ExerciseDifficulty;
}
export interface CourseSummary {
    id: string;
    title: string;
    description: string;
    availability: 'available' | 'preview' | 'in-preparation';
}
export interface CoursePreview extends CourseSummary {
    modules: {id: string; title: string; lessons: {id: string; title: string; slug: string; exercises: ExerciseLink[]}[]}[];
}
export interface CourseManifest {schemaVersion: 1; courses: CourseSummary[]}
export interface LessonPreview {
    course: CourseSummary;
    id: string;
    title: string;
    slug: string;
    revision: number;
    status: string;
    markdown: string;
    exercises: ExerciseLink[];
}
export const lessonPath = (course: string, slug: string) => '/learn/' + course + '/' + slug;
export const exercisePath = (exercise: ExerciseLink) => '/practice/' + exercise.id;
