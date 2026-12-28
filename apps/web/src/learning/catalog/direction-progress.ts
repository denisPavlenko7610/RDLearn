import type {ExerciseProgress, ModuleCheck, ProgressDatabase} from '../../infrastructure/progress/database';
import type {CoursePackage, TrackCourse} from '../content/preview-content';
import {isExerciseChecked, planModuleCheck} from '../review/module-check.ts';

export type Credit = 'course' | 'assessment' | 'self';

export const selfCreditPrefix = 'course-credit/self/';

function selfKey(courseId: string, revision: number) {
    return `${selfCreditPrefix}${courseId}/${revision}`;
}

export function selfCreditCourseId(key: string): string {
    return key.slice(selfCreditPrefix.length, key.lastIndexOf('/'));
}

export function saveSelfCredit(database: ProgressDatabase, courseId: string, revision: number) {
    return database.metadata.put({key: selfKey(courseId, revision), value: Date.now()});
}

export function assessCourse(
    course: CoursePackage,
    exercises: ReadonlyMap<string, ExerciseProgress>,
    checks: ReadonlyMap<string, ModuleCheck>,
    selfCredits: ReadonlySet<string>,
) {
    const revision = course.creditRevision;
    const required = course.modules.flatMap(module =>
        module.lessons.flatMap(lesson => lesson.exercises.filter(exercise => !exercise.optional)),
    );
    const ready = revision !== undefined && required.length > 0 &&
        course.modules.every(module => !module.comingSoon && !module.moreSoon);

    const passed = (exercise: (typeof required)[number]) => isExerciseChecked(exercise, exercises.get(exercise.id));
    if (!ready) return {ready: false, assessment: []};

    const plans = course.modules.map(module => ({module, plan: planModuleCheck(module)}));
    const assessment = course.assessmentRevision !== undefined && plans.every(({plan}) => plan !== null)
        ? plans.flatMap(({module, plan}) => {
            if (!plan) return [];
            const check = checks.get(module.id);
            const complete = check?.passed === true && check.creditRevision === revision &&
                check.assessmentRevision === course.assessmentRevision &&
                check.exerciseId === plan.exercise.id && check.exerciseRevision === plan.exercise.revision &&
                passed(plan.exercise);
            return [{id: module.id, title: module.title, complete}];
        })
        : [];
    let credit: Credit | undefined;
    if (required.every(passed)) credit = 'course';
    else if (assessment.length > 0 && assessment.every(module => module.complete)) credit = 'assessment';
    else if (selfCredits.has(selfKey(course.id, revision))) credit = 'self';
    return {ready, revision, credit, assessment};
}

export function directionStates(
    nodes: readonly TrackCourse[],
    courses: ReadonlyMap<string, ReturnType<typeof assessCourse>>,
) {
    const byId = new Map(nodes.map(node => [node.courseId, node]));
    const settled = new Map<string, boolean>();

    function credited(id: string): boolean {
        const cached = settled.get(id);
        if (cached !== undefined) return cached;
        settled.set(id, false);
        const node = byId.get(id);
        const course = courses.get(id);
        const result = node !== undefined && course?.ready === true && course.credit !== undefined &&
            node.prerequisiteCourseIds.every(credited);
        settled.set(id, result);
        return result;
    }

    return nodes.map(node => ({
        node,
        course: courses.get(node.courseId),
        credited: credited(node.courseId),
        blockers: node.prerequisiteCourseIds.filter(id => !credited(id)).map(id => byId.get(id)?.title ?? id),
    }));
}