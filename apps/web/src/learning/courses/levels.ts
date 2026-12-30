import type {CoursePackage, LevelLadder} from '../content/preview-content.ts';
import {indexProgress, isLessonDone, type NextStepProgress} from '../journey/next-step.ts';
import {findKnownModules, moduleKey} from '../review/module-check.ts';
import {calculateCourseProgress} from './course-progress.ts';

export type LevelState = 'done' | 'open' | 'locked' | 'soon';

export interface LevelView {
    number: number;
    title: string;
    description: string;
    courseId?: string;
    /** Opens the course at the beginning of the level. */
    href?: string;
    topics: string[];
    state: LevelState;
    completedCount: number;
    totalCount: number;
}

export interface LadderView {
    id: string;
    title: string;
    description: string;
    levels: LevelView[];
    /** Share of the ready exercises of all levels that are solved. */
    percentage: number;
}

/** A level is passed when every lesson is done or its module is confirmed by the check. */
export function isPassed(course: CoursePackage, progress: NextStepProgress): boolean {
    const index = indexProgress(progress);
    const known = findKnownModules(progress.checks ?? [], progress.exercises);
    const ready = course.modules.filter(module => module.lessons.length > 0);
    return (
        ready.length > 0 &&
        ready.every(
            module =>
                known.has(moduleKey(course.id, module.id)) ||
                module.lessons.every(lesson => isLessonDone(lesson, index)),
        )
    );
}

function hasOwnWork(course: CoursePackage, progress: NextStepProgress): boolean {
    const {exercises} = indexProgress(progress);
    return course.modules.some(module =>
        module.lessons.some(lesson =>
            lesson.exercises.some(({id}) => {
                const record = exercises.get(id);
                return record !== undefined && (record.attempts > 0 || record.completedAt !== undefined);
            }),
        ),
    );
}

/** The part of the course that belongs to the level. */
function takeModules(course: CoursePackage, modules: readonly string[] | undefined): CoursePackage {
    return modules ? {...course, modules: course.modules.filter(({id}) => modules.includes(id))} : course;
}

/**
 * A level opens after the previous ready one. `skipped` holds the courses the learner chose not to take.
 * Work already done on a level keeps it open, so new rules never take progress away. The parts of one course are all
 * open: the course itself leads through them in order.
 */
export function buildLadder(
    ladder: LevelLadder,
    packages: ReadonlyMap<string, CoursePackage>,
    progress: NextStepProgress,
    skipped: ReadonlySet<string> = new Set(),
): LadderView {
    let completed = 0;
    let total = 0;
    let previousPassed = true;
    let previousCourse: string | undefined;
    const levels = ladder.levels.map(({title, description, courseId, modules, topics = []}, index): LevelView => {
        const whole = courseId === undefined ? undefined : packages.get(courseId);
        const view = {number: index + 1, title, description, topics};
        if (!whole) return {...view, state: 'soon', completedCount: 0, totalCount: 0};
        const course = takeModules(whole, modules);
        const {completedCount, totalCount} = calculateCourseProgress(course, progress.exercises);
        completed += completedCount;
        total += totalCount;
        const passed = isPassed(course, progress);
        const open = previousPassed || previousCourse === course.id || hasOwnWork(whole, progress);
        previousPassed = passed || skipped.has(course.id);
        previousCourse = open ? course.id : undefined;
        return {
            ...view,
            courseId: course.id,
            href: `/learn/${course.id}${modules ? '#' + modules[0] : ''}`,
            state: passed ? 'done' : open ? 'open' : 'locked',
            completedCount,
            totalCount,
        };
    });
    const {id, title, description} = ladder;
    return {id, title, description, levels, percentage: total ? Math.round((completed / total) * 100) : 0};
}

/** The level that has to be passed first; undefined when the course is open. */
export function findLock(ladder: LadderView | undefined, courseId: string): (LevelView & {href: string}) | undefined {
    const levels = ladder?.levels ?? [];
    const index = levels.findIndex(level => level.courseId === courseId);
    if (levels[index]?.state !== 'locked') return undefined;
    const previous = levels.slice(0, index).findLast(level => level.href !== undefined);
    return previous?.href === undefined ? undefined : {...previous, href: previous.href};
}
