import type {ExerciseProgress, ModuleCheck, ProgressDatabase} from '../../infrastructure/progress/database';
import type {CoursePackage, PreviewExerciseLink} from '../content/preview-content';

export const checkQuestionCount = 5;
export const checkPassCount = 4;

type CourseModule = CoursePackage['modules'][number];

export interface CheckQuestionLink {
    id: string;
    lessonSlug: string;
}

export interface ModuleCheckPlan {
    questions: CheckQuestionLink[];
    exercise: PreviewExerciseLink;
}

export function moduleKey(courseId: string, moduleId: string): string {
    return courseId + '/' + moduleId;
}

export function moduleCheckPath(courseId: string, moduleId: string): string {
    return '/check/' + courseId + '/' + moduleId;
}

/**
 * Five questions, taken from the lessons in turn, and the last exercise of the module.
 * Null while the module has too little material for a check.
 */
export function planModuleCheck(module: CourseModule): ModuleCheckPlan | null {
    const exercise = module.lessons
        .flatMap(lesson => lesson.exercises)
        .filter(candidate => !candidate.optional)
        .at(-1);
    const questions = module.lessons
        .flatMap((lesson, order) =>
            (lesson.questionIds ?? []).map((id, round) => ({id, lessonSlug: lesson.slug, round, order})),
        )
        .sort((first, second) => first.round - second.round || first.order - second.order)
        .slice(0, checkQuestionCount)
        .sort((first, second) => first.order - second.order || first.round - second.round)
        .map(({id, lessonSlug}) => ({id, lessonSlug}));
    return exercise && questions.length === checkQuestionCount ? {questions, exercise} : null;
}

export function isCheckExerciseSolved(check: ModuleCheck, record: ExerciseProgress | undefined): boolean {
    return (
        record?.completedAt !== undefined &&
        (record.completedRevision ?? record.contentRevision) >= check.exerciseRevision
    );
}

export function isExerciseChecked(exercise: Pick<PreviewExerciseLink, 'id' | 'revision'>, record: ExerciseProgress | undefined) {
    return record?.completionSource === 'checked' && record.completedAt !== undefined &&
        (record.completedRevision ?? record.contentRevision) === exercise.revision;
}

/** Keys of the modules marked as known: the questions are passed and the exercise is really solved. */
export function findKnownModules(checks: readonly ModuleCheck[], exercises: readonly ExerciseProgress[]): Set<string> {
    const records = new Map(exercises.map(record => [record.exerciseId, record]));
    return new Set(
        checks
            .filter(check => check.passed && isCheckExerciseSolved(check, records.get(check.exerciseId)))
            .map(check => moduleKey(check.courseId, check.moduleId)),
    );
}

export function saveModuleCheck(
    database: ProgressDatabase,
    courseId: string,
    moduleId: string,
    exercise: Pick<PreviewExerciseLink, 'id' | 'revision'>,
    passed: boolean,
    now = Date.now(),
    revisions?: Pick<ModuleCheck, 'assessmentRevision' | 'creditRevision'>,
) {
    return database.moduleChecks.put({
        courseId,
        moduleId,
        exerciseId: exercise.id,
        exerciseRevision: exercise.revision,
        passed,
        updatedAt: now,
        ...revisions,
    });
}
