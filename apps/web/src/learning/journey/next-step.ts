import {exerciseOfDraft} from '../content/course-language.ts';
import type {
    Draft,
    ExerciseProgress,
    LessonProgress,
    ModuleCheck,
    ProgressDatabase,
} from '../../infrastructure/progress/database';
import {messages} from '../../locales/index.ts';
import {exerciseState} from '../courses/course-progress.ts';
import {findKnownModules, moduleKey} from '../review/module-check.ts';
import {exercisePath, introductionCourseId, lessonPath, type CoursePackage, type PreviewExerciseLink} from '../content/preview-content.ts';

export interface NextStepProgress {
    lessons: readonly LessonProgress[];
    exercises: readonly ExerciseProgress[];
    drafts: readonly Pick<Draft, 'exerciseId' | 'updatedAt'>[];
    checks?: readonly ModuleCheck[];
}

export type NextStepReason =
    | 'first-lesson'
    | 'unfinished-exercise'
    | 'next-exercise'
    | 'review'
    | 'next-lesson'
    | 'next-module'
    | 'after-known'
    | 'skipped-lesson'
    | 'next-level'
    | 'introduction-complete'
    | 'course-complete';

export interface NextStep {
    kind: 'exercise' | 'review' | 'lesson' | 'course';
    href: string;
    title: string;
    /** Key of the explanation in messages.nextStep.reasons. */
    reason: NextStepReason;
    minutes?: number;
}

type CourseLesson = CoursePackage['modules'][number]['lessons'][number];

const reviewMinutes = 2;
const exerciseMinutes: Record<PreviewExerciseLink['difficulty'], number> = {easy: 4, medium: 7, hard: 12};

export async function loadNextStepProgress(database: ProgressDatabase): Promise<NextStepProgress> {
    const [lessons, exercises, drafts, checks] = await Promise.all([
        database.lessonProgress.toArray(),
        database.exerciseProgress.toArray(),
        database.drafts.toArray(),
        database.moduleChecks.toArray(),
    ]);
    return {lessons, exercises, drafts, checks};
}

/**
 * The only answer to "what now?": pages must not choose a next step themselves.
 * `reviewReady` is for a learner who has just arrived; a review never interrupts started work.
 */
export function findNextStep(course: CoursePackage, progress: NextStepProgress, reviewReady = false): NextStep | null {
    if (course.modules.every(module => module.lessons.length === 0)) return null;
    // A module the learner already knows is never offered.
    const known = findKnownModules(progress.checks ?? [], progress.exercises);
    const isKnown = (module: CoursePackage['modules'][number]) => known.has(moduleKey(course.id, module.id));
    const lessons = course.modules.filter(module => !isKnown(module)).flatMap(module => module.lessons);
    const courseStep: NextStep = course.nextLevel
        ? {kind: 'lesson', href: course.nextLevel.href, title: course.nextLevel.lessonTitle, reason: 'next-level'}
        : course.id === introductionCourseId
          ? {kind: 'course', href: '/learn', title: messages.courseCatalog.title, reason: 'introduction-complete'}
          : {kind: 'course', href: '/learn/' + course.id, title: course.title, reason: 'course-complete'};
    if (lessons.length === 0) return courseStep;

    const state = indexProgress(progress);
    const pending = (lesson: CourseLesson) => pendingExercises(lesson, state);
    const isDone = (lesson: CourseLesson) => isLessonDone(lesson, state);
    // Only the learner's own work counts: 0 means the exercise was never tried.
    const startedAt = (exercise: PreviewExerciseLink, lesson: CourseLesson) =>
        state.drafts.get(exercise.id) ??
        (state.exercises.get(exercise.id)?.attempts ? (state.lessons.get(lesson.id)?.lastOpenedAt ?? 1) : 0);
    const findStarted = (candidates: readonly CourseLesson[]) =>
        candidates
            .flatMap(lesson => pending(lesson).map(exercise => ({exercise, at: startedAt(exercise, lesson)})))
            .filter(({at}) => at > 0)
            .sort((left, right) => right.at - left.at)[0]?.exercise;

    const lessonStep = (lesson: CourseLesson, reason: NextStepReason): NextStep => ({
        kind: 'lesson',
        href: lessonPath(course.id, lesson.slug),
        title: lesson.title,
        reason,
        minutes: lesson.minutes,
    });
    const exerciseStep = (exercise: PreviewExerciseLink, reason: NextStepReason): NextStep => ({
        kind: 'exercise',
        href: exercisePath(exercise),
        title: exercise.title,
        reason,
        minutes: exerciseMinutes[exercise.difficulty],
    });

    const current = findCurrentLesson(lessons, state);
    if (!current) {
        return lessonStep(lessons[0], course.modules.some(isKnown) ? 'after-known' : 'first-lesson');
    }

    // The current lesson goes first, so a hard exercise left behind does not pull the learner out of it.
    const started = findStarted([current]);
    if (started) return exerciseStep(started, 'unfinished-exercise');
    const [nextExercise] = pending(current);
    if (nextExercise) return exerciseStep(nextExercise, 'next-exercise');
    const startedElsewhere = findStarted(lessons);
    if (startedElsewhere) return exerciseStep(startedElsewhere, 'unfinished-exercise');
    if (reviewReady) {
        return {
            kind: 'review',
            href: '/review',
            title: messages.review.title,
            reason: 'review',
            minutes: reviewMinutes,
        };
    }

    const following = lessons.slice(lessons.indexOf(current) + 1).find(lesson => !isDone(lesson));
    if (following) {
        const module = course.modules.find(({lessons}) => lessons.includes(current));
        const moduleFinished = module?.lessons.every(isDone) === true;
        return lessonStep(following, moduleFinished ? 'next-module' : 'next-lesson');
    }
    const skipped = lessons.find(lesson => !isDone(lesson));
    if (skipped) return lessonStep(skipped, 'skipped-lesson');
    return courseStep;
}

/** Whether the step is the lesson itself or one of its exercises. */
export function lessonHoldsStep(course: Pick<CoursePackage, 'id'>, lesson: CourseLesson, step: NextStep): boolean {
    return (
        lessonPath(course.id, lesson.slug) === step.href ||
        lesson.exercises.some(exercise => exercisePath(exercise) === step.href)
    );
}

export interface StepModule {
    title: string;
    lessons: {id: string; title: string; href: string; done: boolean; current: boolean}[];
}

/** The module that holds the next step, for the map under it. */
export function findStepModule(course: CoursePackage, step: NextStep, progress: NextStepProgress): StepModule | null {
    const holdsStep = (lesson: CourseLesson) => lessonHoldsStep(course, lesson, step);
    const module = course.modules.find(({lessons}) => lessons.some(holdsStep));
    if (!module) return null;

    const state = indexProgress(progress);
    return {
        title: module.title,
        lessons: module.lessons.map(lesson => ({
            id: lesson.id,
            title: lesson.title,
            href: lessonPath(course.id, lesson.slug),
            done: isLessonDone(lesson, state),
            current: holdsStep(lesson),
        })),
    };
}

/** The course the learner worked on last, or the first one. */
export function findActiveCourse(
    courses: readonly CoursePackage[],
    progress: NextStepProgress,
): CoursePackage | undefined {
    const state = indexProgress(progress);
    const activity = (course: CoursePackage) =>
        Math.max(0, ...course.modules.flatMap(module => module.lessons.map(lesson => lastActivity(lesson, state))));
    return courses.reduce<CoursePackage | undefined>(
        (best, course) => (best && activity(best) >= activity(course) ? best : course),
        undefined,
    );
}

/** The lesson the learner worked on last. */
export function findLastLesson(course: CoursePackage, progress: NextStepProgress) {
    return findCurrentLesson(
        course.modules.flatMap(module => module.lessons),
        indexProgress(progress),
    );
}

/** The last draft of every exercise, whatever its language. */
function indexDrafts(drafts: NextStepProgress['drafts']): Map<string, number> {
    const latest = new Map<string, number>();
    for (const {exerciseId, updatedAt} of drafts) {
        const id = exerciseOfDraft(exerciseId);
        latest.set(id, Math.max(updatedAt, latest.get(id) ?? 0));
    }
    return latest;
}

export function indexProgress(progress: NextStepProgress) {
    return {
        lessons: new Map(progress.lessons.map(record => [record.lessonId, record])),
        exercises: new Map(progress.exercises.map(record => [record.exerciseId, record])),
        drafts: indexDrafts(progress.drafts),
    };
}

export type ProgressIndex = ReturnType<typeof indexProgress>;

function pendingExercises(lesson: CourseLesson, state: ProgressIndex): PreviewExerciseLink[] {
    return lesson.exercises.filter(
        exercise => !exercise.optional && exerciseState(exercise, state.exercises.get(exercise.id)) === 'unsolved',
    );
}

export function isLessonDone(lesson: CourseLesson, state: ProgressIndex): boolean {
    return lesson.exercises.some(exercise => !exercise.optional)
        ? pendingExercises(lesson, state).length === 0
        : state.lessons.has(lesson.id);
}

/** Exercises also open without their lesson, from the practice catalog. */
function lastActivity(lesson: CourseLesson, state: ProgressIndex): number {
    return Math.max(
        state.lessons.get(lesson.id)?.lastOpenedAt ?? 0,
        ...lesson.exercises.map(({id}) => {
            const record = state.exercises.get(id);
            return Math.max(state.drafts.get(id) ?? 0, record?.completedAt ?? 0, record?.attempts ? 1 : 0);
        }),
    );
}

function findCurrentLesson(lessons: readonly CourseLesson[], state: ProgressIndex): CourseLesson | undefined {
    let current: CourseLesson | undefined;
    let latest = 0;
    for (const lesson of lessons) {
        const at = lastActivity(lesson, state);
        if (at > latest) {
            current = lesson;
            latest = at;
        }
    }
    return current;
}
