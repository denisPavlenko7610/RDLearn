import {exerciseState} from './course-progress.ts';
import {findKnownModules, moduleKey, planModuleCheck} from '../review/module-check.ts';
import {indexProgress, isLessonDone, lessonHoldsStep, type NextStep, type NextStepProgress} from '../journey/next-step.ts';
import type {CoursePackage} from '../content/preview-content.ts';

/** 'caught-up': every ready lesson is done, the rest of the module is still being written. */
/** 'known': passed by the module check, the lessons stay open. */
export type DistrictState = 'done' | 'known' | 'now' | 'ahead' | 'caught-up' | 'soon';

type CourseModule = CoursePackage['modules'][number];

export interface MapLesson {
    id: string;
    slug: string;
    title: string;
    minutes?: number;
    done: boolean;
    /** The next step is in this lesson. */
    here: boolean;
    solvedCount: number;
    exerciseCount: number;
    /** An exercise has changed since the learner solved it. */
    updated: boolean;
}

export interface MapDistrict {
    id: string;
    title: string;
    description?: string;
    state: DistrictState;
    /** Undefined when nothing in the module has a time yet. */
    minutes?: number;
    moreSoon: boolean;
    /** The module has enough material for the check. */
    checkable: boolean;
    doneCount: number;
    lessons: MapLesson[];
}

/** Without progress every ready module simply lies ahead. */
export function buildCourseMap(
    course: CoursePackage,
    progress: NextStepProgress = {lessons: [], exercises: [], drafts: []},
    step: NextStep | null = null,
): MapDistrict[] {
    const index = indexProgress(progress);
    const known = findKnownModules(progress.checks ?? [], progress.exercises);
    return course.modules.map(module => {
        const lessons = module.lessons.map((lesson): MapLesson => {
            const states = lesson.exercises
                .filter(exercise => !exercise.optional)
                .map(exercise => exerciseState(exercise, index.exercises.get(exercise.id)));
            return {
                id: lesson.id,
                slug: lesson.slug,
                title: lesson.title,
                minutes: lesson.minutes,
                done: isLessonDone(lesson, index),
                here: step !== null && lessonHoldsStep(course, lesson, step),
                solvedCount: states.filter(state => state === 'solved').length,
                exerciseCount: states.length,
                updated: states.includes('updated'),
            };
        });
        const minutes = lessons.reduce((sum, lesson) => sum + (lesson.minutes ?? 0), 0);
        return {
            id: module.id,
            title: module.title,
            description: module.description,
            state: districtState(module, lessons, known.has(moduleKey(course.id, module.id))),
            checkable: planModuleCheck(module) !== null,
            minutes: minutes || undefined,
            moreSoon: module.moreSoon === true,
            doneCount: lessons.filter(lesson => lesson.done).length,
            lessons,
        };
    });
}

function districtState(module: CourseModule, lessons: readonly MapLesson[], known: boolean): DistrictState {
    if (lessons.length === 0) return 'soon';
    if (lessons.some(lesson => lesson.here)) return 'now';
    if (!lessons.every(lesson => lesson.done)) return known ? 'known' : 'ahead';
    return module.moreSoon ? 'caught-up' : 'done';
}
